import os
import sys
import datetime

# Configure isolated test SQLite DB before importing main
os.environ["DATABASE_URL"] = "sqlite:///./test_budgetstar.db"
os.environ["SERPILAS_USERS_DB"] = "./test_users.db"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import main
import models
import schemas
from database import SessionLocal, engine

def run_tests():
    if os.path.exists("./test_budgetstar.db"):
        os.remove("./test_budgetstar.db")
    if os.path.exists("./test_users.db"):
        os.remove("./test_users.db")

    models.Base.metadata.create_all(bind=engine)
    main.run_schema_migrations()
    db = SessionLocal()

    try:
        uid = "user_test_123"

        # 1. Create restockable Stock Product with initial stock = 10, cost = 20.0, price = 50.0
        prod = main.create_product(
            schemas.ProductCreate(
                sku="CBL-01",
                name="Custom Workshop Cable",
                category="Parts & Materials",
                cost_price=20.0,
                selling_price=50.0,
                stock_quantity=10,
                reorder_threshold=3,
                is_stock_item=True,
            ),
            user_id=uid,
            db=db,
        )
        assert prod.id is not None
        assert prod.stock_quantity == 10
        assert prod.is_stock_item is True

        # 2. Log a Personal Expense -> should NOT affect business summary or inventory
        personal_tx = main.create_transaction(
            schemas.TransactionCreate(
                date=datetime.date.today(),
                description="Personal Grocery Run",
                amount=85.50,
                necessity=4,
                method="Credit Card",
                category="Groceries",
                ledger_scope="personal",
                transaction_type="expense",
            ),
            user_id=uid,
            db=db,
        )
        assert personal_tx.ledger_scope == "personal"

        # 3. Log a Business Sale of 3 units -> stock should become 7, unit_cost_at_sale = 20.0
        sale_tx = main.create_transaction(
            schemas.TransactionCreate(
                date=datetime.date.today(),
                description="Sold 3 Custom Workshop Cables",
                amount=150.0,
                method="Credit Card",
                category="Sales Revenue",
                ledger_scope="business",
                transaction_type="sale",
                customer="Acme Studio",
                to_party="Business Checking",
                invoice_ref="INV-101",
                inventory_item_id=prod.id,
                inventory_quantity=3,
            ),
            user_id=uid,
            db=db,
        )
        db.refresh(prod)
        assert prod.stock_quantity == 7, f"Expected stock 7, got {prod.stock_quantity}"
        assert sale_tx.unit_cost_at_sale == 20.0

        # 4. Verify strict ledger isolation on read_transactions & get_summary
        personal_list = main.read_transactions(ledger_scope="personal", user_id=uid, db=db)
        business_list = main.read_transactions(ledger_scope="business", user_id=uid, db=db)
        assert len(personal_list) == 1
        assert len(business_list) == 1

        biz_summary = main.get_summary(ledger_scope="business", user_id=uid, db=db)
        assert biz_summary["revenue"] == 150.0
        assert biz_summary["cogs"] == 60.0  # 3 units * $20 cost
        assert biz_summary["net_profit"] == 90.0  # $150 - $60

        # 5. Update Sale Transaction from 3 units to 5 units -> reverses +3 (to 10) then deducts 5 (to 5)
        updated_sale = main.update_transaction(
            sale_tx.id,
            schemas.TransactionUpdate(
                inventory_quantity=5,
                amount=250.0,
            ),
            user_id=uid,
            db=db,
        )
        db.refresh(prod)
        assert prod.stock_quantity == 5, f"Expected stock 5 after update, got {prod.stock_quantity}"

        # 6. Delete Sale Transaction -> stock should revert to 10
        main.delete_transaction(sale_tx.id, user_id=uid, db=db)
        db.refresh(prod)
        assert prod.stock_quantity == 10, f"Expected stock 10 after delete, got {prod.stock_quantity}"

        # 7. Create a Workshop Tool in the same products table -> must stay isolated from For-Sale KPIs, low stock & sales
        tool_item = main.create_product(
            schemas.ProductCreate(
                item_type="tool",
                sku="TL-HAKKO-01",
                name="Hakko FX-888D Soldering Station",
                category="Soldering & Electronics",
                cost_price=119.0,
                selling_price=250.0,  # Should be forced to 0.0 for tools
                stock_quantity=1,
                reorder_threshold=5,  # Should be forced to 0 for tools
                tested_status="Working",
                source_location="Workbench",
                listing_channel="eBay",  # Should be cleared for tools
            ),
            user_id=uid,
            db=db,
        )
        assert tool_item.item_type == "tool"
        assert tool_item.selling_price == 0.0
        assert tool_item.listing_channel is None
        assert tool_item.reorder_threshold == 0

        inv_only = main.read_products(item_type="inventory", user_id=uid, db=db)
        tools_only = main.read_products(item_type="tool", user_id=uid, db=db)
        low_stock_items = main.read_products(low_stock=True, user_id=uid, db=db)
        assert len(inv_only) == 1 and inv_only[0].id == prod.id
        assert len(tools_only) == 1 and tools_only[0].id == tool_item.id
        assert all(p.id != tool_item.id for p in low_stock_items), "Tools must not trigger low_stock alerts"

        # Business summary should keep inventory valuation strictly for-sale and report tools separately
        biz_summary_with_tool = main.get_summary(ledger_scope="business", user_id=uid, db=db)
        assert biz_summary_with_tool["active_products_count"] == 1
        assert biz_summary_with_tool["inventory_asset_value"] == 200.0  # 10 units * $20
        assert biz_summary_with_tool["inventory_retail_value"] == 500.0  # 10 units * $50
        assert biz_summary_with_tool["low_stock_count"] == 0
        assert biz_summary_with_tool["tools_count"] == 1
        assert biz_summary_with_tool["tools_units_count"] == 1
        assert biz_summary_with_tool["tools_total_value"] == 119.0

        # Adjusting tool stock should work cleanly
        adjusted_tool = main.adjust_stock_endpoint(
            tool_item.id,
            schemas.InventoryAdjustmentRequest(delta=1, reason="manual_adjustment", notes="Bought second unit"),
            user_id=uid,
            db=db,
        )
        assert adjusted_tool.stock_quantity == 2

        # Attempting to link a tool to a sale must fail with 400
        sale_blocked = False
        try:
            main.create_transaction(
                schemas.TransactionCreate(
                    date=datetime.date.today(),
                    description="Invalid tool sale",
                    amount=100.0,
                    method="Cash",
                    category="Sales Revenue",
                    ledger_scope="business",
                    transaction_type="sale",
                    inventory_item_id=tool_item.id,
                    inventory_quantity=1,
                ),
                user_id=uid,
                db=db,
            )
        except main.HTTPException as exc:
            sale_blocked = exc.status_code == 400
        assert sale_blocked, "Linking a tool to a sale transaction should raise HTTP 400"

        # 7b. Create a One-Off resale item (is_stock_item=False, qty=1) -> should NOT trigger low stock even at qty=1 or qty=0
        one_off = main.create_product(
            schemas.ProductCreate(
                item_type="inventory",
                is_stock_item=False,
                name="Vintage ThinkPad X220",
                category="Systems",
                cost_price=40.0,
                selling_price=120.0,
                stock_quantity=1,
                reorder_threshold=5,
            ),
            user_id=uid,
            db=db,
        )
        assert one_off.is_stock_item is False
        # One-off at qty=1 must not appear in low_stock
        low_with_one_off = main.read_products(low_stock=True, user_id=uid, db=db)
        assert all(p.id != one_off.id for p in low_with_one_off), "One-off item should not trigger low_stock"

        # Mark one-off sold (qty -> 0) and verify include_sold=False hides it without deleting
        main.adjust_stock_endpoint(
            one_off.id,
            schemas.InventoryAdjustmentRequest(delta=-1, reason="sale", notes="Sold one-off laptop"),
            user_id=uid,
            db=db,
        )
        available_only = main.read_products(item_type="inventory", include_sold=False, user_id=uid, db=db)
        all_inv_with_sold = main.read_products(item_type="inventory", include_sold=True, user_id=uid, db=db)
        assert all(p.id != one_off.id for p in available_only), "Sold one-off should be filtered out when include_sold=False"
        assert any(p.id == one_off.id for p in all_inv_with_sold), "Sold one-off must remain preserved in DB"
        low_after_sold = main.read_products(low_stock=True, user_id=uid, db=db)
        assert all(p.id != one_off.id for p in low_after_sold), "Sold one-off must not trigger low_stock"
        summary_after_one_off = main.get_summary(ledger_scope="business", user_id=uid, db=db)
        assert summary_after_one_off["low_stock_count"] == 0
        assert summary_after_one_off["in_stock_products_count"] == 1
        assert summary_after_one_off["sold_out_products_count"] == 1

        # 7c. Regression test: buying inventory (as Inventory/COGS expense) AND selling it with unit_cost_at_sale must NEVER double-count COGS or cash
        gpu = main.create_product(
            schemas.ProductCreate(
                item_type="inventory",
                is_stock_item=False,
                name="1650 Graphics Card",
                category="Hardware & Electronics",
                cost_price=100.0,
                selling_price=100.35,
                stock_quantity=1,
            ),
            user_id=uid,
            db=db,
        )
        gpu_buy_tx = main.create_transaction(
            schemas.TransactionCreate(
                date=datetime.date.today(),
                description="1650 graphics card",
                amount=100.0,
                method="Company Cash",
                category="Inventory / COGS",
                ledger_scope="business",
                transaction_type="expense",
            ),
            user_id=uid,
            db=db,
        )
        gpu_sale_tx = main.create_transaction(
            schemas.TransactionCreate(
                date=datetime.date.today(),
                description="eBay sale",
                amount=100.35,
                method="Company Debit Card",
                category="Sales Revenue",
                ledger_scope="business",
                transaction_type="sale",
                inventory_item_id=gpu.id,
                inventory_quantity=1,
                unit_cost_at_sale=100.0,
            ),
            user_id=uid,
            db=db,
        )
        no_double_summary = main.get_summary(ledger_scope="business", user_id=uid, db=db)
        assert no_double_summary["revenue"] == 100.35
        assert no_double_summary["total_expenses"] == 100.0, f"Expected 100.0, got {no_double_summary['total_expenses']}"
        assert no_double_summary["net_cash_balance"] == 0.35, f"Expected 0.35, got {no_double_summary['net_cash_balance']}"
        assert no_double_summary["cogs"] == 100.0, f"Expected COGS 100.0, got {no_double_summary['cogs']}"
        assert no_double_summary["operating_expenses"] == 0.0, f"Expected ops 0.0, got {no_double_summary['operating_expenses']}"
        assert no_double_summary["net_profit"] == 0.35, f"Expected net_profit 0.35, got {no_double_summary['net_profit']}"
        main.delete_transaction(gpu_sale_tx.id, user_id=uid, db=db)
        main.delete_transaction(gpu_buy_tx.id, user_id=uid, db=db)
        main.delete_product(gpu.id, user_id=uid, db=db)

        # 7d. Test Split Transactions (create, update, delete across Personal & Business)
        split_created = main.create_split_transactions(
            schemas.SplitTransactionRequest(
                items=[
                    schemas.TransactionCreate(
                        date=datetime.date.today(),
                        description="Target Run — Weekly groceries",
                        amount=60.0,
                        necessity=4,
                        method="Credit Card",
                        category="Groceries",
                        ledger_scope="personal",
                        transaction_type="expense",
                    ),
                    schemas.TransactionCreate(
                        date=datetime.date.today(),
                        description="Target Run — Birthday gift",
                        amount=25.0,
                        necessity=3,
                        method="Credit Card",
                        category="Gifts",
                        ledger_scope="personal",
                        transaction_type="expense",
                    ),
                ]
            ),
            user_id=uid,
            db=db,
        )
        assert len(split_created) == 2
        gid = split_created[0].split_group_id
        assert gid and split_created[1].split_group_id == gid

        # Update split group to 3 lines totaling $95.00
        split_updated = main.update_split_transactions(
            gid,
            schemas.SplitTransactionRequest(
                items=[
                    schemas.TransactionCreate(
                        date=datetime.date.today(),
                        description="Target Run — Weekly groceries",
                        amount=55.0,
                        necessity=4,
                        method="Credit Card",
                        category="Groceries",
                        ledger_scope="personal",
                        transaction_type="expense",
                    ),
                    schemas.TransactionCreate(
                        date=datetime.date.today(),
                        description="Target Run — Birthday gift",
                        amount=25.0,
                        necessity=3,
                        method="Credit Card",
                        category="Gifts",
                        ledger_scope="personal",
                        transaction_type="expense",
                    ),
                    schemas.TransactionCreate(
                        date=datetime.date.today(),
                        description="Target Run — Board game",
                        amount=15.0,
                        necessity=2,
                        method="Credit Card",
                        category="Fun",
                        ledger_scope="personal",
                        transaction_type="expense",
                    ),
                ]
            ),
            user_id=uid,
            db=db,
        )
        assert len(split_updated) == 3
        assert all(tx.split_group_id == gid for tx in split_updated)
        assert round(sum(tx.amount for tx in split_updated), 2) == 95.0

        # Delete entire split group atomically
        del_res = main.delete_split_transactions(gid, user_id=uid, db=db)
        assert del_res["ok"] is True and del_res["deleted"] == 3

        # 8. Soft delete product, one-off & tool -> is_active becomes False
        main.delete_product(prod.id, user_id=uid, db=db)
        main.delete_product(one_off.id, user_id=uid, db=db)
        main.delete_product(tool_item.id, user_id=uid, db=db)
        active_prods = main.read_products(include_inactive=False, user_id=uid, db=db)
        assert len(active_prods) == 0

        # 9. Test MCP API key generation and verification
        key_res = main.create_mcp_api_key(schemas.McpKeyCreate(name="Claude Desktop", scope="read_write"), user_id=uid)
        assert key_res["key"].startswith("sp_live_")
        verified = main.auth.verify_api_key(key_res["key"])
        assert verified is not None and verified["clerk_id"] == uid

        print("ALL BACKEND TESTS PASSED SUCCESSFULLY!")
    finally:
        db.close()
        if os.path.exists("./test_budgetstar.db"):
            os.remove("./test_budgetstar.db")
        if os.path.exists("./test_users.db"):
            os.remove("./test_users.db")

if __name__ == "__main__":
    run_tests()
