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

        # 1. Create Product with initial stock = 10, cost = 20.0, price = 50.0
        prod = main.create_product(
            schemas.ProductCreate(
                sku="CBL-01",
                name="Custom Workshop Cable",
                category="Parts & Materials",
                cost_price=20.0,
                selling_price=50.0,
                stock_quantity=10,
                reorder_threshold=3,
            ),
            user_id=uid,
            db=db,
        )
        assert prod.id is not None
        assert prod.stock_quantity == 10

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

        # 7. Soft delete product -> is_active becomes False
        main.delete_product(prod.id, user_id=uid, db=db)
        active_prods = main.read_products(include_inactive=False, user_id=uid, db=db)
        assert len(active_prods) == 0

        # 8. Test MCP API key generation and verification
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
