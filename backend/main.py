import os
import datetime
import random
import json
import io
import uuid
import zipfile
import xml.etree.ElementTree as ET
import hmac
from fastapi import FastAPI, Depends, HTTPException, Query, Body, Form, status, File, UploadFile, Request
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
import models, schemas
import auth
from auth import get_current_user_id, verify_storage_quota
from database import SessionLocal, engine
from services.inventory import (
    apply_transaction_inventory,
    reverse_transaction_inventory,
    adjust_product_stock,
)
from services import nextcloud as nc_service
from fastapi.middleware.cors import CORSMiddleware
from datetime import date, timedelta

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="BudgetStar API",
    version="2.5.4",
    description="Clean, open-source personal & business finance, inventory, budgeting, and asset tracking API.",
    root_path=os.environ.get("API_ROOT_PATH", "/api"),
)

def run_schema_migrations():
    """Ensure all required columns, tables, and indices exist on SQLite before any ORM operations."""
    try:
        auth.init_api_keys_table()
        with engine.connect() as conn:
            # 1. Ensure products and inventory_movements tables exist
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS products (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id VARCHAR NOT NULL DEFAULT 'default',
                    item_type VARCHAR NOT NULL DEFAULT 'inventory',
                    sku VARCHAR,
                    name VARCHAR NOT NULL,
                    description TEXT,
                    category VARCHAR NOT NULL DEFAULT 'General',
                    cost_price FLOAT NOT NULL DEFAULT 0.0,
                    selling_price FLOAT NOT NULL DEFAULT 0.0,
                    stock_quantity INTEGER NOT NULL DEFAULT 0,
                    reorder_threshold INTEGER NOT NULL DEFAULT 5,
                    is_stock_item BOOLEAN NOT NULL DEFAULT 0,
                    tested_status VARCHAR NOT NULL DEFAULT 'Untested',
                    source_location VARCHAR,
                    listing_channel VARCHAR,
                    image_url VARCHAR,
                    nextcloud_folder_path VARCHAR,
                    is_active BOOLEAN NOT NULL DEFAULT 1,
                    created_at TIMESTAMP,
                    updated_at TIMESTAMP
                )
            """))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_products_user_id ON products (user_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_products_sku ON products (sku)"))

            prod_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(products)")).fetchall()]
            if prod_cols:
                if "item_type" not in prod_cols:
                    conn.execute(text("ALTER TABLE products ADD COLUMN item_type VARCHAR NOT NULL DEFAULT 'inventory'"))
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_products_item_type ON products (item_type)"))
                conn.execute(text("UPDATE products SET item_type = 'inventory' WHERE item_type IS NULL OR item_type = ''"))
                if "is_stock_item" not in prod_cols:
                    conn.execute(text("ALTER TABLE products ADD COLUMN is_stock_item BOOLEAN NOT NULL DEFAULT 0"))
                if "tested_status" not in prod_cols:
                    conn.execute(text("ALTER TABLE products ADD COLUMN tested_status VARCHAR NOT NULL DEFAULT 'Untested'"))
                if "source_location" not in prod_cols:
                    conn.execute(text("ALTER TABLE products ADD COLUMN source_location VARCHAR"))
                if "listing_channel" not in prod_cols:
                    conn.execute(text("ALTER TABLE products ADD COLUMN listing_channel VARCHAR"))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS inventory_movements (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id VARCHAR NOT NULL DEFAULT 'default',
                    product_id INTEGER NOT NULL,
                    transaction_id INTEGER,
                    change_delta INTEGER NOT NULL,
                    reason VARCHAR NOT NULL,
                    notes VARCHAR,
                    timestamp TIMESTAMP
                )
            """))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_inventory_movements_user_id ON inventory_movements (user_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_inventory_movements_product_id ON inventory_movements (product_id)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_inventory_movements_transaction_id ON inventory_movements (transaction_id)"))

            # 2. user_id across all tables
            tables = ['transactions', 'savings', 'savings_accounts', 'goals', 'recurrings', 'assets', 'products', 'inventory_movements']
            for table in tables:
                cols = [row[1] for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()]
                if cols and "user_id" not in cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN user_id VARCHAR DEFAULT 'default'"))
                    conn.execute(text(f"CREATE INDEX IF NOT EXISTS ix_{table}_user_id ON {table} (user_id)"))

            # 3. Recurrings table columns
            rec_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(recurrings)")).fetchall()]
            if rec_cols:
                if "user" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN user VARCHAR DEFAULT 'User 1'"))
                if "notes" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN notes VARCHAR"))
                if "day" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN day VARCHAR"))
                if "method" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN method VARCHAR DEFAULT 'Cash'"))
                if "auto_log" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN auto_log BOOLEAN DEFAULT 1"))
                if "auto_log_start" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN auto_log_start VARCHAR"))
                if "last_logged_date" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN last_logged_date VARCHAR"))
                if "ledger_scope" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN ledger_scope VARCHAR NOT NULL DEFAULT 'personal'"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_recurrings_ledger_scope ON recurrings (ledger_scope)"))

            # 4. Transactions table columns (including Business Mode & Inventory attributes)
            tx_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(transactions)")).fetchall()]
            if tx_cols:
                if "is_reimbursed" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN is_reimbursed BOOLEAN DEFAULT 0"))
                if "reimbursement_amount" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN reimbursement_amount FLOAT DEFAULT 0.0"))
                if "ledger_scope" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN ledger_scope VARCHAR NOT NULL DEFAULT 'personal'"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_transactions_ledger_scope ON transactions (ledger_scope)"))
                if "transaction_type" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN transaction_type VARCHAR NOT NULL DEFAULT 'expense'"))
                if "to_party" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN to_party VARCHAR"))
                if "from_party" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN from_party VARCHAR"))
                if "customer" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN customer VARCHAR"))
                if "invoice_ref" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN invoice_ref VARCHAR"))
                if "department" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN department VARCHAR"))
                if "miles" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN miles FLOAT NOT NULL DEFAULT 0.0"))
                if "location" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN location VARCHAR"))
                if "inventory_item_id" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN inventory_item_id INTEGER"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_transactions_inventory_item_id ON transactions (inventory_item_id)"))
                if "inventory_quantity" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN inventory_quantity INTEGER NOT NULL DEFAULT 0"))
                if "unit_cost_at_sale" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN unit_cost_at_sale FLOAT NOT NULL DEFAULT 0.0"))
                if "nextcloud_file_path" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN nextcloud_file_path VARCHAR"))
                if "nextcloud_file_url" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN nextcloud_file_url VARCHAR"))
                if "pool_allocations" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN pool_allocations TEXT"))
                if "split_group_id" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN split_group_id VARCHAR"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_transactions_split_group_id ON transactions (split_group_id)"))

                # Ensure legacy transactions have non-null ledger_scope and transaction_type
                conn.execute(text("UPDATE transactions SET ledger_scope = 'personal' WHERE ledger_scope IS NULL OR ledger_scope = ''"))
                conn.execute(text("UPDATE transactions SET transaction_type = 'expense' WHERE transaction_type IS NULL OR transaction_type = ''"))
                conn.execute(text("UPDATE transactions SET department = 'Auto-Allocated' WHERE transaction_type = 'sale' AND (department IS NULL OR department = 'Direct Sales' OR department = 'Sales')"))

            # 5. Assets table columns
            asset_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(assets)")).fetchall()]
            if asset_cols:
                if "user" not in asset_cols:
                    conn.execute(text("ALTER TABLE assets ADD COLUMN user VARCHAR DEFAULT 'User 1'"))

            # 6. Goals table columns
            goal_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(goals)")).fetchall()]
            if goal_cols:
                if "next_amount" not in goal_cols:
                    conn.execute(text("ALTER TABLE goals ADD COLUMN next_amount FLOAT"))
                if "effective_month" not in goal_cols:
                    conn.execute(text("ALTER TABLE goals ADD COLUMN effective_month VARCHAR"))
                if "ledger_scope" not in goal_cols:
                    conn.execute(text("ALTER TABLE goals ADD COLUMN ledger_scope VARCHAR NOT NULL DEFAULT 'personal'"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_goals_ledger_scope ON goals (ledger_scope)"))

            # 7. User settings table & new columns
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS user_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id VARCHAR UNIQUE,
                    settings_json TEXT NOT NULL DEFAULT '{}',
                    app_mode VARCHAR NOT NULL DEFAULT 'personal',
                    business_name VARCHAR,
                    departments TEXT,
                    nextcloud_url VARCHAR,
                    nextcloud_username VARCHAR,
                    nextcloud_token VARCHAR,
                    nextcloud_receipts_folder VARCHAR DEFAULT '/Receipts',
                    updated_at TIMESTAMP
                )
            """))
            conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_user_settings_user_id ON user_settings (user_id)"))

            us_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(user_settings)")).fetchall()]
            if us_cols:
                if "app_mode" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN app_mode VARCHAR NOT NULL DEFAULT 'personal'"))
                if "business_name" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN business_name VARCHAR"))
                if "departments" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN departments TEXT"))
                if "nextcloud_url" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN nextcloud_url VARCHAR"))
                if "nextcloud_username" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN nextcloud_username VARCHAR"))
                if "nextcloud_token" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN nextcloud_token VARCHAR"))
                if "nextcloud_receipts_folder" not in us_cols:
                    conn.execute(text("ALTER TABLE user_settings ADD COLUMN nextcloud_receipts_folder VARCHAR DEFAULT '/Receipts'"))

            conn.commit()
            print("Database schema verified and migrations applied successfully.")
    except Exception as mig_err:
        print("Schema migration error:", mig_err)

@app.on_event("startup")
def startup_init():
    # 1. Run migrations first before opening any ORM sessions
    run_schema_migrations()

    # 2. Open ORM session for initial data prepopulation
    db = SessionLocal()
    try:
        # Prepopulate default savings accounts if none exist
        if db.query(models.SavingsAccount).count() == 0:
            defaults = ["Emergency Fund", "Checking Account", "High-Yield Savings", "Investment Reserve"]
            for name in defaults:
                db_acc = models.SavingsAccount(name=name, user="User 1", user_id="default")
                db.add(db_acc)
            db.commit()
            print("Successfully prepopulated default savings accounts")
    except Exception as e:
        print("Startup data initialization error:", e)
    finally:
        db.close()

# CORS Middleware: Explicit origins for credentials and cross-origin security
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS",
    "https://budgetstar.serpilas.com,https://serpilas.com,http://localhost:3000,http://localhost:3025,http://100.109.216.35:3025,http://192.168.1.206:3025"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in ALLOWED_ORIGINS if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Health check
@app.get("/health")
def health_check():
    return {"status": "ok", "app": "BudgetStar", "version": "2.5.4"}

# --- User Settings & UI Preferences ---

@app.get("/settings/")
def get_user_settings(
    email: Optional[str] = None,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    beta_eligible = auth.is_user_beta_eligible(uid, email=email)
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if not setting or not setting.settings_json:
        return {
            "isBetaEligible": beta_eligible,
            "betaEnabled": beta_eligible,
            "activeVersion": "2.6.0b" if beta_eligible else "2.5.4",
        }
    try:
        data = json.loads(setting.settings_json)
        if setting.app_mode and "appMode" not in data:
            data["appMode"] = setting.app_mode
        if setting.business_name and "businessName" not in data:
            data["businessName"] = setting.business_name
        # Never return raw nextcloud_token in GET response
        if "nextcloudToken" in data:
            data["hasNextcloudToken"] = bool(data.pop("nextcloudToken"))
        stored_email = data.get("userEmail") or email
        is_eligible = beta_eligible or auth.is_user_beta_eligible(uid, email=stored_email)
        data["isBetaEligible"] = is_eligible
        if not is_eligible:
            data["betaEnabled"] = False
            data["activeVersion"] = "2.5.4"
        else:
            if "betaEnabled" not in data:
                data["betaEnabled"] = True
            data["activeVersion"] = "2.6.0b" if data["betaEnabled"] else "2.5.4"
        return data
    except Exception:
        return {
            "isBetaEligible": beta_eligible,
            "betaEnabled": beta_eligible,
            "activeVersion": "2.6.0b" if beta_eligible else "2.5.4",
        }

@app.put("/settings/")
def update_user_settings(payload: dict = Body(...), user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    # Never persist raw Nextcloud secrets inside the generic settings JSON blob
    if isinstance(payload, dict) and "nextcloudToken" in payload:
        payload = {k: v for k, v in payload.items() if k != "nextcloudToken"}
    payload_str = json.dumps(payload)
    verify_storage_quota(db, uid, incoming_bytes=len(payload_str.encode('utf-8')))
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    app_mode = payload.get("appMode") or payload.get("app_mode") or "personal"
    business_name = payload.get("businessName") or payload.get("business_name")
    departments = json.dumps(payload.get("departments", [])) if isinstance(payload.get("departments"), list) else None

    if not setting:
        setting = models.UserSettings(
            user_id=uid,
            settings_json=payload_str,
            app_mode=app_mode,
            business_name=business_name,
            departments=departments,
        )
        db.add(setting)
    else:
        setting.settings_json = payload_str
        setting.app_mode = app_mode
        if business_name is not None:
            setting.business_name = business_name
        if departments is not None:
            setting.departments = departments
        setting.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(setting)
    return json.loads(setting.settings_json)

# --- User Storage Quota (1 GB) ---

@app.get("/user/storage")
def get_user_storage(user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    limit = auth.MAX_USER_STORAGE_BYTES
    if not user_id:
        return {
            "authenticated": False,
            "user_id": None,
            "used_bytes": 0,
            "limit_bytes": limit,
            "limit_human": "1 GB",
            "percent_used": 0.0
        }
    used_bytes = auth.get_user_storage_footprint(db, user_id)
    return {
        "authenticated": True,
        "user_id": user_id,
        "used_bytes": used_bytes,
        "used_human": f"{used_bytes / (1024*1024):.2f} MB",
        "limit_bytes": limit,
        "limit_human": "1 GB",
        "percent_used": round((used_bytes / limit) * 100, 4)
    }

# --- MCP & Personal API Keys ---

@app.get("/mcp/keys")
def get_mcp_api_keys(user_id: Optional[str] = Depends(get_current_user_id)):
    uid = user_id or "default"
    return {"keys": auth.list_api_keys(uid)}

@app.post("/mcp/keys")
def create_mcp_api_key(req: schemas.McpKeyCreate, user_id: Optional[str] = Depends(get_current_user_id)):
    uid = user_id or "default"
    created = auth.create_api_key(uid, name=req.name, scope=req.scope)
    return created

@app.delete("/mcp/keys/{key_id}")
def delete_mcp_api_key(key_id: int, user_id: Optional[str] = Depends(get_current_user_id)):
    uid = user_id or "default"
    ok = auth.revoke_api_key(uid, key_id)
    if not ok:
        raise HTTPException(status_code=404, detail="API key not found")
    return {"ok": True}

import mcp_server
app.include_router(mcp_server.router)

# --- Products & Inventory Management ---

@app.get("/products/", response_model=List[schemas.Product])
def read_products(
    search: Optional[str] = None,
    category: Optional[str] = None,
    item_type: Optional[str] = None,
    is_stock_item: Optional[bool] = None,
    low_stock: Optional[bool] = None,
    include_sold: bool = True,
    include_inactive: bool = False,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    query = db.query(models.Product).filter(models.Product.user_id == uid)
    if not include_inactive:
        query = query.filter(models.Product.is_active == True)
    if item_type:
        norm_type = item_type.lower().strip()
        if norm_type in ("inventory", "tool"):
            query = query.filter(models.Product.item_type == norm_type)
    if is_stock_item is not None:
        query = query.filter(models.Product.is_stock_item == is_stock_item)
    if not include_sold:
        query = query.filter(models.Product.stock_quantity > 0)
    if category:
        query = query.filter(models.Product.category == category)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (models.Product.name.ilike(s))
            | (models.Product.sku.ilike(s))
            | (models.Product.description.ilike(s))
        )
    products = query.order_by(models.Product.name.asc()).all()
    if low_stock is True:
        products = [
            p for p in products
            if (p.item_type or "inventory") != "tool"
            and bool(p.is_stock_item)
            and p.stock_quantity <= p.reorder_threshold
        ]
    return products

@app.post("/products/", response_model=schemas.Product)
def create_product(
    product: schemas.ProductCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    verify_storage_quota(db, uid, incoming_bytes=256)
    try:
        data = product.dict()
        data["user_id"] = uid
        norm_type = (data.get("item_type") or "inventory").lower().strip()
        data["item_type"] = "tool" if norm_type == "tool" else "inventory"
        if data["item_type"] == "tool":
            data["selling_price"] = 0.0
            data["listing_channel"] = None
            data["reorder_threshold"] = 0
            data["is_stock_item"] = False
        db_product = models.Product(**data)
        db.add(db_product)
        db.flush()

        if db_product.stock_quantity > 0:
            movement = models.InventoryMovement(
                user_id=uid,
                product_id=db_product.id,
                transaction_id=None,
                change_delta=db_product.stock_quantity,
                reason="restock",
                notes="Initial opening stock",
                timestamp=datetime.datetime.utcnow(),
            )
            db.add(movement)

        db.commit()
        db.refresh(db_product)
        return db_product
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create product: {str(e)}")

@app.put("/products/{product_id}", response_model=schemas.Product)
def update_product(
    product_id: int,
    product: schemas.ProductUpdate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_product = (
        db.query(models.Product)
        .filter(models.Product.id == product_id, models.Product.user_id == uid)
        .first()
    )
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    try:
        update_data = product.dict(exclude_unset=True)
        if "item_type" in update_data and update_data["item_type"] is not None:
            norm_type = str(update_data["item_type"]).lower().strip()
            update_data["item_type"] = "tool" if norm_type == "tool" else "inventory"
        effective_type = update_data.get("item_type", db_product.item_type or "inventory")
        if effective_type == "tool":
            update_data["selling_price"] = 0.0
            update_data["listing_channel"] = None
            update_data["reorder_threshold"] = 0
            update_data["is_stock_item"] = False
        old_stock = db_product.stock_quantity
        if "stock_quantity" in update_data and update_data["stock_quantity"] is not None:
            if update_data["stock_quantity"] < 0:
                raise HTTPException(status_code=400, detail="Stock quantity cannot be negative.")
            delta = int(update_data["stock_quantity"]) - int(old_stock)
            if delta != 0:
                movement = models.InventoryMovement(
                    user_id=uid,
                    product_id=db_product.id,
                    transaction_id=None,
                    change_delta=delta,
                    reason="manual_adjustment",
                    notes=f"Direct stock edit ({old_stock} -> {update_data['stock_quantity']})",
                    timestamp=datetime.datetime.utcnow(),
                )
                db.add(movement)

        for key, value in update_data.items():
            setattr(db_product, key, value)
        db_product.updated_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(db_product)
        return db_product
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update product: {str(e)}")

@app.delete("/products/{product_id}")
def delete_product(
    product_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_product = (
        db.query(models.Product)
        .filter(models.Product.id == product_id, models.Product.user_id == uid)
        .first()
    )
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    try:
        # Soft delete to preserve foreign key & historical transaction integrity
        db_product.is_active = False
        db_product.updated_at = datetime.datetime.utcnow()
        db.commit()
        return {"ok": True, "archived": True, "id": product_id}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to archive product: {str(e)}")

@app.post("/products/{product_id}/adjust_stock", response_model=schemas.Product)
def adjust_stock_endpoint(
    product_id: int,
    req: schemas.InventoryAdjustmentRequest,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    try:
        db_product = adjust_product_stock(
            db=db,
            user_id=uid,
            product_id=product_id,
            delta=req.delta,
            reason=req.reason,
            notes=req.notes,
        )
        db.commit()
        db.refresh(db_product)
        return db_product
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to adjust stock: {str(e)}")

@app.get("/products/{product_id}/movements", response_model=List[schemas.InventoryMovement])
def get_product_movements(
    product_id: int,
    limit: int = 50,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    return (
        db.query(models.InventoryMovement)
        .filter(
            models.InventoryMovement.product_id == product_id,
            models.InventoryMovement.user_id == uid,
        )
        .order_by(models.InventoryMovement.id.desc())
        .limit(limit)
        .all()
    )

# --- Transactions ---

@app.post("/transactions/", response_model=schemas.Transaction)
def create_transaction(
    transaction: schemas.TransactionCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    verify_storage_quota(db, uid, incoming_bytes=256)
    try:
        data = transaction.dict()
        data["user_id"] = uid
        data["ledger_scope"] = (data.get("ledger_scope") or "personal").lower().strip()
        data["transaction_type"] = (data.get("transaction_type") or "expense").lower().strip()

        # Execute inventory stock adjustment hook if linked to a product
        unit_cost = apply_transaction_inventory(
            db=db,
            user_id=uid,
            transaction_type=data["transaction_type"],
            inventory_item_id=data.get("inventory_item_id"),
            inventory_quantity=int(data.get("inventory_quantity") or 0),
            transaction_id=None,
        )
        if unit_cost > 0 and not data.get("unit_cost_at_sale"):
            data["unit_cost_at_sale"] = unit_cost

        db_transaction = models.Transaction(**data)
        db.add(db_transaction)
        db.flush()

        # Attach transaction_id to the movement record created in this session
        if db_transaction.inventory_item_id and int(db_transaction.inventory_quantity or 0) > 0:
            latest_mov = (
                db.query(models.InventoryMovement)
                .filter(
                    models.InventoryMovement.user_id == uid,
                    models.InventoryMovement.product_id == db_transaction.inventory_item_id,
                    models.InventoryMovement.transaction_id == None,
                )
                .order_by(models.InventoryMovement.id.desc())
                .first()
            )
            if latest_mov:
                latest_mov.transaction_id = db_transaction.id

        db.commit()
        db.refresh(db_transaction)
        return db_transaction
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create transaction: {str(e)}")

@app.post("/transactions/split", response_model=List[schemas.Transaction])
def create_split_transactions(
    req: schemas.SplitTransactionRequest,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    if not req.items or len(req.items) < 2:
        raise HTTPException(status_code=400, detail="A split transaction must contain at least 2 split lines.")
    verify_storage_quota(db, uid, incoming_bytes=len(req.items) * 256)
    group_id = (req.items[0].split_group_id or "").strip() or f"split_{uuid.uuid4().hex[:12]}"
    created: List[models.Transaction] = []
    try:
        for item in req.items:
            data = item.dict()
            data["user_id"] = uid
            data["ledger_scope"] = (data.get("ledger_scope") or "personal").lower().strip()
            data["transaction_type"] = (data.get("transaction_type") or "expense").lower().strip()
            data["split_group_id"] = group_id

            unit_cost = apply_transaction_inventory(
                db=db,
                user_id=uid,
                transaction_type=data["transaction_type"],
                inventory_item_id=data.get("inventory_item_id"),
                inventory_quantity=int(data.get("inventory_quantity") or 0),
                transaction_id=None,
            )
            if unit_cost > 0 and not data.get("unit_cost_at_sale"):
                data["unit_cost_at_sale"] = unit_cost

            db_tx = models.Transaction(**data)
            db.add(db_tx)
            db.flush()

            if db_tx.inventory_item_id and int(db_tx.inventory_quantity or 0) > 0:
                latest_mov = (
                    db.query(models.InventoryMovement)
                    .filter(
                        models.InventoryMovement.user_id == uid,
                        models.InventoryMovement.product_id == db_tx.inventory_item_id,
                        models.InventoryMovement.transaction_id == None,
                    )
                    .order_by(models.InventoryMovement.id.desc())
                    .first()
                )
                if latest_mov:
                    latest_mov.transaction_id = db_tx.id
            created.append(db_tx)

        db.commit()
        for row in created:
            db.refresh(row)
        return created
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create split transactions: {str(e)}")

@app.put("/transactions/split/{split_group_id}", response_model=List[schemas.Transaction])
def update_split_transactions(
    split_group_id: str,
    req: schemas.SplitTransactionRequest,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    if not req.items or len(req.items) < 1:
        raise HTTPException(status_code=400, detail="Provide at least 1 transaction line.")
    existing = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.user_id == uid,
            models.Transaction.split_group_id == split_group_id,
        )
        .all()
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Split transaction group not found")

    verify_storage_quota(db, uid, incoming_bytes=len(req.items) * 256)
    keep_group_id = split_group_id if len(req.items) >= 2 else None
    created: List[models.Transaction] = []
    try:
        for old_tx in existing:
            reverse_transaction_inventory(db, uid, old_tx)
            db.delete(old_tx)
        db.flush()

        for item in req.items:
            data = item.dict()
            data["user_id"] = uid
            data["ledger_scope"] = (data.get("ledger_scope") or "personal").lower().strip()
            data["transaction_type"] = (data.get("transaction_type") or "expense").lower().strip()
            data["split_group_id"] = keep_group_id

            unit_cost = apply_transaction_inventory(
                db=db,
                user_id=uid,
                transaction_type=data["transaction_type"],
                inventory_item_id=data.get("inventory_item_id"),
                inventory_quantity=int(data.get("inventory_quantity") or 0),
                transaction_id=None,
            )
            if unit_cost > 0 and not data.get("unit_cost_at_sale"):
                data["unit_cost_at_sale"] = unit_cost

            db_tx = models.Transaction(**data)
            db.add(db_tx)
            db.flush()
            created.append(db_tx)

        db.commit()
        for row in created:
            db.refresh(row)
        return created
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update split transactions: {str(e)}")

@app.delete("/transactions/split/{split_group_id}")
def delete_split_transactions(
    split_group_id: str,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    existing = (
        db.query(models.Transaction)
        .filter(
            models.Transaction.user_id == uid,
            models.Transaction.split_group_id == split_group_id,
        )
        .all()
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Split transaction group not found")
    try:
        for old_tx in existing:
            reverse_transaction_inventory(db, uid, old_tx)
            db.delete(old_tx)
        db.commit()
        return {"ok": True, "deleted": len(existing)}
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete split transactions: {str(e)}")

@app.post("/transactions/bulk_import")
def bulk_import_transactions(req: schemas.BulkImportRequest, user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    est_bytes = len(req.transactions) * 256
    verify_storage_quota(db, uid, incoming_bytes=est_bytes)
    try:
        if req.mode == "overwrite":
            db.query(models.Transaction).filter(models.Transaction.user_id == uid).delete()
        for t in req.transactions:
            data = t.dict()
            data["user_id"] = uid
            data["ledger_scope"] = (data.get("ledger_scope") or "personal").lower().strip()
            db_transaction = models.Transaction(**data)
            db.add(db_transaction)
        db.commit()
        return {"ok": True, "count": len(req.transactions), "mode": req.mode}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Bulk import failed: {str(e)}")

def parse_spreadsheet_bytes(file_bytes: bytes):
    with zipfile.ZipFile(io.BytesIO(file_bytes)) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            tree = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in tree.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si"):
                t = si.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")
                shared.append(t.text if t is not None else "")

        wb = ET.fromstring(z.read("xl/workbook.xml"))
        sheets = [s.attrib["name"] for s in wb.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheets")]

        tx_list = []
        inv_list = []

        tx_sheet_idx = None
        inv_sheet_idx = None
        for i, s in enumerate(sheets):
            if "transaction" in s.lower():
                tx_sheet_idx = i
            elif "inventory" in s.lower():
                inv_sheet_idx = i

        if tx_sheet_idx is not None:
            tree = ET.fromstring(z.read(f"xl/worksheets/sheet{tx_sheet_idx+1}.xml"))
            rows = tree.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheetData/{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row")
            for r in rows[1:]:
                vals = []
                for c in r.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}c"):
                    t = c.attrib.get("t")
                    v = c.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v")
                    val = v.text if v is not None else ""
                    if t == "s" and val.isdigit() and int(val) < len(shared):
                        val = shared[int(val)]
                    vals.append(val)
                if len(vals) >= 3 and any(vals[:3]):
                    date_val = vals[0]
                    amt_val = vals[1]
                    desc_val = vals[2]
                    cust = vals[3] if len(vals) > 3 else ""
                    miles_val = vals[4] if len(vals) > 4 else "0"
                    rcpt = vals[5] if len(vals) > 5 else ""
                    loc = vals[6] if len(vals) > 6 else ""
                    ptype = vals[7] if len(vals) > 7 else ""
                    reimb = vals[8] if len(vals) > 8 else ""

                    if not desc_val.strip() and not amt_val.strip():
                        continue
                    try:
                        amt = float(amt_val)
                    except Exception:
                        amt = 0.0
                    try:
                        miles = float(miles_val) if miles_val else 0.0
                    except Exception:
                        miles = 0.0
                    try:
                        d = datetime.date(1899, 12, 30) + datetime.timedelta(days=int(float(date_val)))
                    except Exception:
                        d = datetime.date.today()

                    is_sale = (amt > 0) or ("income" in ptype.lower())
                    tx_type = "sale" if is_sale else "expense"
                    cat = "Income" if is_sale else "Business Expense"
                    is_reimb = ("reimbur" in ptype.lower())
                    is_reimbursed = (reimb.strip().lower() == "yes") if is_reimb else False
                    method = "Employee Reimbursement" if is_reimb else ("Credit Card" if is_sale else "Company Credit Card")

                    dl = desc_val.lower()
                    if is_sale:
                        dept = "Auto-Allocated"
                    elif "ad" in dl or "craigslist" in dl:
                        dept = "Marketing & Ads"
                    elif any(w in dl for w in ["part", "keyboard", "supplies", "yard sale", "drive", "charger", "ram", "cord", "hardware"]):
                        dept = "Inventory & Parts"
                    elif any(w in dl for w in ["llc", "filing", "registration", "shipping", "dump", "tool"]):
                        dept = "Operations & Tools"
                    else:
                        dept = "Operations & Tools"

                    tx_list.append({
                        "date": d,
                        "description": desc_val.strip() or "Business Item",
                        "amount": abs(amt),
                        "category": cat,
                        "transaction_type": tx_type,
                        "ledger_scope": "business",
                        "department": dept,
                        "method": method,
                        "customer": cust.strip() or None,
                        "miles": miles,
                        "location": loc.strip() or None,
                        "is_reimbursed": is_reimbursed,
                        "reimbursement_amount": abs(amt) if (is_reimb and is_reimbursed) else 0.0,
                        "nextcloud_file_url": rcpt.strip() if rcpt.strip().startswith("http") else None,
                        "nextcloud_file_path": rcpt.strip() if rcpt.strip() and not rcpt.strip().startswith("http") else None,
                    })

        if inv_sheet_idx is not None:
            tree = ET.fromstring(z.read(f"xl/worksheets/sheet{inv_sheet_idx+1}.xml"))
            rows = tree.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheetData/{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row")
            for r in rows[1:]:
                vals = []
                for c in r.findall("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}c"):
                    t = c.attrib.get("t")
                    v = c.find("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v")
                    val = v.text if v is not None else ""
                    if t == "s" and val.isdigit() and int(val) < len(shared):
                        val = shared[int(val)]
                    vals.append(val)
                if len(vals) >= 1 and vals[0].strip():
                    name = vals[0].strip()
                    chan = vals[1].strip() if len(vals) > 1 and vals[1].strip() else "Inventory"
                    tested = vals[2].strip() if len(vals) > 2 and vals[2].strip() else "Untested"
                    source = vals[3].strip() if len(vals) > 3 and vals[3].strip() else None
                    cnt_str = vals[4] if len(vals) > 4 else "1"
                    notes = vals[5].strip() if len(vals) > 5 and vals[5].strip() else None
                    try:
                        cnt = max(0, int(float(cnt_str)))
                    except Exception:
                        cnt = 1
                    inv_list.append({
                        "name": name,
                        "listing_channel": chan,
                        "tested_status": tested,
                        "source_location": source,
                        "stock_quantity": cnt,
                        "description": notes,
                        "category": "Hardware & Electronics",
                        "cost_price": 0.0,
                        "selling_price": 0.0,
                        "is_active": True,
                    })

        return tx_list, inv_list

@app.post("/business/import-spreadsheet")
async def import_business_spreadsheet(
    file: Optional[UploadFile] = File(None),
    mode: str = Query("append", description="Import mode: 'append' or 'overwrite'"),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Import transactions and inventory from an uploaded Excel (.xlsx) file
    or Susan's inbox spreadsheet (/app/inbox/Logs_1794426150860.xlsx).
    """
    uid = user_id or "default"
    file_bytes = None
    if file and file.filename:
        file_bytes = await file.read()
    elif auth.is_user_beta_eligible(uid):
        # Admin/beta-only fallback for local inbox spreadsheet
        candidates = [
            "/app/inbox/Logs_1794426150860.xlsx",
            "/home/susan/inbox/susan/Logs_1794426150860.xlsx",
        ]
        for p in candidates:
            if os.path.exists(p):
                with open(p, "rb") as f:
                    file_bytes = f.read()
                break

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Please upload an Excel (.xlsx) spreadsheet file to import."
        )

    try:
        tx_list, inv_list = parse_spreadsheet_bytes(file_bytes)
        verify_storage_quota(db, uid, incoming_bytes=(len(tx_list) + len(inv_list)) * 256)

        if mode.lower() == "overwrite":
            db.query(models.Transaction).filter(
                models.Transaction.user_id == uid,
                models.Transaction.ledger_scope == "business",
            ).delete()
            db.query(models.Product).filter(models.Product.user_id == uid).delete()

        # Add products
        added_products = 0
        for p in inv_list:
            if mode.lower() != "overwrite":
                existing = db.query(models.Product).filter(
                    models.Product.user_id == uid,
                    models.Product.name == p["name"]
                ).first()
                if existing:
                    existing.stock_quantity = p["stock_quantity"]
                    existing.tested_status = p["tested_status"]
                    existing.source_location = p["source_location"]
                    existing.listing_channel = p["listing_channel"]
                    continue
            p["user_id"] = uid
            db.add(models.Product(**p))
            added_products += 1

        # Add transactions
        added_txs = 0
        total_miles = 0.0
        for t in tx_list:
            t["user_id"] = uid
            total_miles += t.get("miles", 0.0)
            db.add(models.Transaction(**t))
            added_txs += 1

        db.commit()
        return {
            "ok": True,
            "mode": mode,
            "imported_transactions": added_txs,
            "imported_products": added_products,
            "total_miles_logged": round(total_miles, 1),
            "detail": f"Successfully imported {added_txs} transactions and {added_products} inventory items into Business ledger."
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process spreadsheet: {str(e)}")

@app.post("/backup/restore")
def restore_backup(backup: schemas.BackupRestoreRequest, user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    incoming_bytes = len(str(backup.dict()))
    verify_storage_quota(db, uid, incoming_bytes=incoming_bytes)
    try:
        if backup.products is not None:
            db.query(models.Product).filter(models.Product.user_id == uid).delete()
            for p in backup.products:
                d = p.dict()
                d["user_id"] = uid
                d["item_type"] = "tool" if (d.get("item_type") or "").lower().strip() == "tool" else "inventory"
                db.add(models.Product(**d))
        if backup.transactions is not None:
            db.query(models.Transaction).filter(models.Transaction.user_id == uid).delete()
            for t in backup.transactions:
                d = t.dict()
                d["user_id"] = uid
                d["ledger_scope"] = (d.get("ledger_scope") or "personal").lower().strip()
                db.add(models.Transaction(**d))
        if backup.goals is not None:
            db.query(models.Goal).filter(models.Goal.user_id == uid).delete()
            for g in backup.goals:
                g_data = g.dict()
                g_data["user_id"] = uid
                g_data["ledger_scope"] = (g_data.get("ledger_scope") or "personal").lower().strip()
                if isinstance(g_data.get("category"), list):
                    g_data["category"] = ", ".join(str(c).strip() for c in g_data["category"] if str(c).strip())
                db.add(models.Goal(**g_data))
        if backup.recurrings is not None:
            db.query(models.Recurring).filter(models.Recurring.user_id == uid).delete()
            for r in backup.recurrings:
                d = r.dict()
                d["user_id"] = uid
                d["ledger_scope"] = (d.get("ledger_scope") or "personal").lower().strip()
                db.add(models.Recurring(**d))
        if backup.assets is not None:
            db.query(models.Asset).filter(models.Asset.user_id == uid).delete()
            for a in backup.assets:
                d = a.dict()
                d["user_id"] = uid
                db.add(models.Asset(**d))
        if backup.savings is not None:
            db.query(models.Saving).filter(models.Saving.user_id == uid).delete()
            for s in backup.savings:
                d = s.dict()
                d["user_id"] = uid
                db.add(models.Saving(**d))
        if backup.savings_accounts is not None:
            db.query(models.SavingsAccount).filter(models.SavingsAccount.user_id == uid).delete()
            for sa in backup.savings_accounts:
                d = sa.dict()
                d["user_id"] = uid
                db.add(models.SavingsAccount(**d))
        if backup.settings is not None:
            payload_str = json.dumps(backup.settings)
            setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
            if not setting:
                db.add(models.UserSettings(user_id=uid, settings_json=payload_str))
            else:
                setting.settings_json = payload_str
                setting.updated_at = datetime.datetime.utcnow()
        db.commit()
        return {"ok": True, "detail": "Backup restored successfully to database"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Backup restore failed: {str(e)}")

@app.get("/transactions/", response_model=List[schemas.Transaction])
def read_transactions(
    skip: int = 0,
    limit: int = 10000,
    ledger_scope: Optional[str] = None,
    transaction_type: Optional[str] = None,
    customer: Optional[str] = None,
    to_party: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    query = db.query(models.Transaction).filter(models.Transaction.user_id == uid)
    if ledger_scope:
        query = query.filter(models.Transaction.ledger_scope == ledger_scope.lower().strip())
    if transaction_type:
        query = query.filter(models.Transaction.transaction_type == transaction_type.lower().strip())
    if customer:
        query = query.filter(models.Transaction.customer.ilike(f"%{customer.strip()}%"))
    if to_party:
        query = query.filter(models.Transaction.to_party.ilike(f"%{to_party.strip()}%"))
    if category:
        query = query.filter(models.Transaction.category.ilike(f"%{category.strip()}%"))
    if start_date:
        query = query.filter(models.Transaction.date >= start_date)
    if end_date:
        query = query.filter(models.Transaction.date <= end_date)
    return query.order_by(models.Transaction.date.desc(), models.Transaction.id.desc()).offset(skip).limit(limit).all()

@app.get("/transactions/summary")
def get_summary(
    ledger_scope: Optional[str] = "personal",
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    scope = (ledger_scope or "personal").lower().strip()
    query = db.query(models.Transaction).filter(
        models.Transaction.user_id == uid,
        models.Transaction.ledger_scope == scope,
    )
    if start_date:
        query = query.filter(models.Transaction.date >= start_date)
    if end_date:
        query = query.filter(models.Transaction.date <= end_date)

    transactions = query.all()
    if scope == "business":
        revenue = 0.0
        cogs_sales = 0.0
        restock_spend = 0.0
        operating_expenses = 0.0
        payroll_spend = 0.0
        total_miles = 0.0
        pending_reimbursements = 0.0

        for t in transactions:
            amt = float(t.amount or 0.0)
            tx_type = (t.transaction_type or "expense").lower().strip()
            cat_lower = (t.category or "").lower().strip()
            total_miles += float(getattr(t, "miles", 0.0) or 0.0)

            if "reimbur" in (t.method or "").lower() and not t.is_reimbursed and tx_type in ("expense", "restock"):
                pending_reimbursements += amt

            if tx_type == "sale" or cat_lower in ("income", "sales / revenue"):
                revenue += amt
                if (t.inventory_quantity or 0) > 0 and (t.unit_cost_at_sale or 0.0) > 0:
                    cogs_sales += float(t.unit_cost_at_sale) * int(t.inventory_quantity)
            elif tx_type == "transfer":
                continue
            elif tx_type == "restock" or "inventory" in cat_lower or "cogs" in cat_lower:
                restock_spend += amt
            elif (
                tx_type in ("pay_employee", "owner_draw")
                or "pay employee" in cat_lower
                or "owner draw" in cat_lower
            ):
                payroll_spend += amt
            else:
                operating_expenses += amt

        # Cash-basis invariant: inventory purchases (restock or Inventory/COGS expenses) are
        # counted once in restock_spend; never deduct both restock_spend and unit_cost_at_sale.
        total_cogs = restock_spend if restock_spend > 0 else cogs_sales
        net_profit = revenue - total_cogs - operating_expenses
        margin_pct = round((net_profit / revenue) * 100, 2) if revenue > 0 else 0.0
        total_expenses = round(operating_expenses + restock_spend + payroll_spend, 2)
        net_cash_balance = round(revenue - total_expenses, 2)

        products = (
            db.query(models.Product)
            .filter(models.Product.user_id == uid, models.Product.is_active == True)
            .all()
        )
        for_sale_products = [p for p in products if (p.item_type or "inventory") != "tool"]
        tool_items = [p for p in products if (p.item_type or "inventory") == "tool"]
        inv_cost_val = sum((p.cost_price or 0.0) * (p.stock_quantity or 0) for p in for_sale_products)
        inv_retail_val = sum((p.selling_price or 0.0) * (p.stock_quantity or 0) for p in for_sale_products)
        low_stock_count = sum(
            1 for p in for_sale_products
            if bool(p.is_stock_item) and (p.stock_quantity or 0) <= (p.reorder_threshold or 5)
        )
        in_stock_products_count = sum(1 for p in for_sale_products if (p.stock_quantity or 0) > 0)
        sold_out_products_count = sum(1 for p in for_sale_products if (p.stock_quantity or 0) <= 0)
        tools_total_val = sum((p.cost_price or 0.0) * (p.stock_quantity or 0) for p in tool_items)
        tools_units_count = sum(int(p.stock_quantity or 0) for p in tool_items)

        # Calculate savings reserves & available funds from user's budget pools
        user_setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
        budget_pools = []
        if user_setting and user_setting.settings_json:
            try:
                sj = json.loads(user_setting.settings_json)
                budget_pools = sj.get("budgetPools") or []
            except Exception:
                pass
        if not budget_pools:
            budget_pools = [
                {"name": "Marketing & Ads", "percentage": 10, "type": "budget"},
                {"name": "Inventory & Parts", "percentage": 40, "type": "budget"},
                {"name": "Operations & Tools", "percentage": 20, "type": "budget"},
                {"name": "Pay Employee", "percentage": 15, "type": "budget"},
                {"name": "Taxes & Reserves", "percentage": 15, "type": "savings"},
            ]
        savings_rate = sum(
            float(p.get("percentage") or 0.0)
            for p in budget_pools
            if p.get("type") == "savings" or (p.get("type") != "budget" and any(k in (p.get("name") or "").lower() for k in ["tax", "reserve", "saving"]))
        )
        total_reserves_saved = round((max(0.0, net_cash_balance) * savings_rate) / 100.0, 2)
        available_funds = round(max(0.0, net_cash_balance - total_reserves_saved), 2)

        return {
            "ledger_scope": "business",
            "revenue": round(revenue, 2),
            "total_expenses": total_expenses,
            "net_cash_balance": net_cash_balance,
            "total_reserves_saved": total_reserves_saved,
            "available_funds": available_funds,
            "operating_cash": available_funds,
            "savings_rate_percent": savings_rate,
            "pending_reimbursements": round(pending_reimbursements, 2),
            "total_miles": round(total_miles, 1),
            "cogs": round(total_cogs, 2),
            "sold_inventory_cost": round(cogs_sales, 2),
            "restock_spend": round(restock_spend, 2),
            "operating_expenses": round(operating_expenses, 2),
            "payroll_spend": round(payroll_spend, 2),
            "owner_draws": round(payroll_spend, 2),
            "net_profit": round(net_profit, 2),
            "profit_margin_percent": margin_pct,
            "inventory_asset_value": round(inv_cost_val, 2),
            "inventory_retail_value": round(inv_retail_val, 2),
            "active_products_count": len(for_sale_products),
            "in_stock_products_count": in_stock_products_count,
            "sold_out_products_count": sold_out_products_count,
            "low_stock_count": low_stock_count,
            "tools_count": len(tool_items),
            "tools_units_count": tools_units_count,
            "tools_total_value": round(tools_total_val, 2),
            "count": len(transactions),
        }

    settings_dict = {}
    user_setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if user_setting and user_setting.settings_json:
        try:
            settings_dict = json.loads(user_setting.settings_json) or {}
        except Exception:
            settings_dict = {}

    tithing_enabled = bool(settings_dict.get("tithingEnabled") or settings_dict.get("incomeTrackingMode") == "tithing")
    tithing_pct = 10.0

    def _is_tithing(tx) -> bool:
        return (tx.category or "").strip().lower() in ("tithing", "giving")

    total_spent = sum(
        t.amount - (t.reimbursement_amount or 0.0)
        for t in transactions
        if (t.category or "").lower() != "income"
        and (t.transaction_type or "expense").lower() != "sale"
        and not (tithing_enabled and _is_tithing(t))
    )
    tithing_paid = sum(t.amount for t in transactions if _is_tithing(t)) if tithing_enabled else 0.0
    if tithing_enabled:
        total_income = tithing_paid * (100.0 / tithing_pct) - tithing_paid
    else:
        total_income = sum(
            t.amount
            for t in transactions
            if (t.category or "").lower() == "income" or (t.transaction_type or "").lower() == "sale"
        )
    return {
        "ledger_scope": "personal",
        "total_spent": round(total_spent, 2),
        "total_income": round(total_income, 2),
        "net_cashflow": round(total_income - total_spent, 2),
        "count": len(transactions),
    }

@app.put("/transactions/{transaction_id}", response_model=schemas.Transaction)
def update_transaction(
    transaction_id: int,
    transaction: schemas.TransactionUpdate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_transaction = (
        db.query(models.Transaction)
        .filter(models.Transaction.id == transaction_id, models.Transaction.user_id == uid)
        .first()
    )
    if db_transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    try:
        # 1. Reverse prior inventory stock alterations first
        reverse_transaction_inventory(db, uid, db_transaction)

        # 2. Apply field updates
        update_data = transaction.dict(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_transaction, key, value)

        # 3. Apply new inventory stock alterations if linked
        unit_cost = apply_transaction_inventory(
            db=db,
            user_id=uid,
            transaction_type=db_transaction.transaction_type,
            inventory_item_id=db_transaction.inventory_item_id,
            inventory_quantity=int(db_transaction.inventory_quantity or 0),
            transaction_id=db_transaction.id,
        )
        if unit_cost > 0 and "unit_cost_at_sale" not in update_data:
            db_transaction.unit_cost_at_sale = unit_cost

        db.commit()
        db.refresh(db_transaction)
        return db_transaction
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update transaction: {str(e)}")

@app.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    transaction = (
        db.query(models.Transaction)
        .filter(models.Transaction.id == transaction_id, models.Transaction.user_id == uid)
        .first()
    )
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    try:
        # Automatically revert stock alterations caused by the deleted transaction
        reverse_transaction_inventory(db, uid, transaction)
        db.delete(transaction)
        db.commit()
        return {"ok": True}
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete transaction: {str(e)}")

# --- Goals ---

@app.post("/goals/", response_model=schemas.Goal)
def create_goal(
    goal: schemas.GoalCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    try:
        goal_data = goal.dict()
        goal_data["user_id"] = uid
        goal_data["ledger_scope"] = (goal_data.get("ledger_scope") or "personal").lower().strip()
        if isinstance(goal_data.get("category"), list):
            goal_data["category"] = ", ".join(str(c).strip() for c in goal_data["category"] if str(c).strip())
        
        # Duplicate validation within same user_id and ledger_scope
        user_str = (goal_data.get("user") or "Shared").strip().lower()
        cat_str = goal_data.get("category") or ""
        norm_incoming = ", ".join(sorted([c.strip().lower() for c in cat_str.split(",") if c.strip()]))

        existing_goals = (
            db.query(models.Goal)
            .filter(
                models.Goal.user_id == uid,
                models.Goal.ledger_scope == goal_data["ledger_scope"],
            )
            .all()
        )
        for eg in existing_goals:
            eg_user = (eg.user or "Shared").strip().lower()
            eg_norm = ", ".join(sorted([c.strip().lower() for c in (eg.category or "").split(",") if c.strip()]))
            if eg_user == user_str and eg_norm == norm_incoming:
                raise HTTPException(
                    status_code=400,
                    detail=f"A goal for '{cat_str}' already exists for {goal_data.get('user') or 'Shared'}."
                )

        db_goal = models.Goal(**goal_data)
        db.add(db_goal)
        db.commit()
        db.refresh(db_goal)
        return db_goal
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create goal: {str(e)}")

@app.get("/goals/", response_model=List[schemas.Goal])
def read_goals(
    skip: int = 0,
    limit: int = 100,
    ledger_scope: Optional[str] = Query(None),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    query = db.query(models.Goal).filter(models.Goal.user_id == uid)
    if ledger_scope:
        query = query.filter(models.Goal.ledger_scope == ledger_scope.lower().strip())
    goals = query.all()
    current_month = datetime.date.today().strftime("%Y-%m")
    needs_commit = False
    for g in goals:
        if g.next_amount is not None and g.effective_month and current_month >= g.effective_month:
            g.amount = g.next_amount
            g.next_amount = None
            g.effective_month = None
            needs_commit = True
    if needs_commit:
        try:
            db.commit()
        except Exception:
            db.rollback()

    goals.sort(key=lambda g: ((g.user or "Shared").lower() not in ["shared", "both"], (g.user or "").lower(), g.id or 0))
    return goals[skip : skip + limit]

@app.put("/goals/{goal_id}", response_model=schemas.Goal)
def update_goal(
    goal_id: int,
    goal: schemas.GoalCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_goal = db.query(models.Goal).filter(models.Goal.id == goal_id, models.Goal.user_id == uid).first()
    if db_goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    try:
        goal_data = goal.dict()
        goal_data["ledger_scope"] = (goal_data.get("ledger_scope") or db_goal.ledger_scope or "personal").lower().strip()
        if isinstance(goal_data.get("category"), list):
            goal_data["category"] = ", ".join(str(c).strip() for c in goal_data["category"] if str(c).strip())
        
        user_str = (goal_data.get("user") or db_goal.user or "Shared").strip().lower()
        cat_str = goal_data.get("category") or db_goal.category or ""
        norm_incoming = ", ".join(sorted([c.strip().lower() for c in cat_str.split(",") if c.strip()]))

        existing_goals = (
            db.query(models.Goal)
            .filter(
                models.Goal.id != goal_id,
                models.Goal.user_id == uid,
                models.Goal.ledger_scope == goal_data["ledger_scope"],
            )
            .all()
        )
        for eg in existing_goals:
            eg_user = (eg.user or "Shared").strip().lower()
            eg_norm = ", ".join(sorted([c.strip().lower() for c in (eg.category or "").split(",") if c.strip()]))
            if eg_user == user_str and eg_norm == norm_incoming:
                raise HTTPException(
                    status_code=400,
                    detail=f"A goal for '{cat_str}' already exists for {goal_data.get('user') or 'Shared'}."
                )

        for key, value in goal_data.items():
            setattr(db_goal, key, value)
        db.commit()
        db.refresh(db_goal)
        return db_goal
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update goal: {str(e)}")

@app.delete("/goals/{goal_id}")
def delete_goal(
    goal_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    goal = db.query(models.Goal).filter(models.Goal.id == goal_id, models.Goal.user_id == uid).first()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    try:
        db.delete(goal)
        db.commit()
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete goal: {str(e)}")

# --- Recurring Purchases ---

@app.post("/recurrings/", response_model=schemas.Recurring)
def create_recurring(
    recurring: schemas.RecurringCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    try:
        data = recurring.dict()
        data["user_id"] = uid
        data["ledger_scope"] = (data.get("ledger_scope") or "personal").lower().strip()
        db_recurring = models.Recurring(**data)
        db.add(db_recurring)
        db.commit()
        db.refresh(db_recurring)
        return db_recurring
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create recurring: {str(e)}")

@app.get("/recurrings/", response_model=List[schemas.Recurring])
def read_recurrings(
    skip: int = 0,
    limit: int = 100,
    ledger_scope: Optional[str] = Query(None),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    query = db.query(models.Recurring).filter(models.Recurring.user_id == uid)
    if ledger_scope:
        query = query.filter(models.Recurring.ledger_scope == ledger_scope.lower().strip())
    return query.offset(skip).limit(limit).all()

@app.put("/recurrings/{recurring_id}", response_model=schemas.Recurring)
def update_recurring(
    recurring_id: int,
    recurring: schemas.RecurringCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_recurring = db.query(models.Recurring).filter(models.Recurring.id == recurring_id, models.Recurring.user_id == uid).first()
    if db_recurring is None:
        raise HTTPException(status_code=404, detail="Recurring not found")
    try:
        for key, value in recurring.dict().items():
            setattr(db_recurring, key, value)
        db.commit()
        db.refresh(db_recurring)
        return db_recurring
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update recurring: {str(e)}")

@app.delete("/recurrings/{recurring_id}")
def delete_recurring(
    recurring_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    recurring = db.query(models.Recurring).filter(models.Recurring.id == recurring_id, models.Recurring.user_id == uid).first()
    if recurring is None:
        raise HTTPException(status_code=404, detail="Recurring not found")
    try:
        db.delete(recurring)
        db.commit()
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete recurring: {str(e)}")

# --- Assets ---

@app.post("/assets/", response_model=schemas.Asset)
def create_asset(
    asset: schemas.AssetCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    try:
        data = asset.dict()
        data["user_id"] = uid
        db_asset = models.Asset(**data)
        db.add(db_asset)
        db.commit()
        db.refresh(db_asset)
        return db_asset
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create asset: {str(e)}")

@app.get("/assets/", response_model=List[schemas.Asset])
def read_assets(
    skip: int = 0,
    limit: int = 100,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    return db.query(models.Asset).filter(models.Asset.user_id == uid).offset(skip).limit(limit).all()

@app.put("/assets/{asset_id}", response_model=schemas.Asset)
def update_asset(
    asset_id: int,
    asset: schemas.AssetCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_asset = db.query(models.Asset).filter(models.Asset.id == asset_id, models.Asset.user_id == uid).first()
    if db_asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")
    try:
        for key, value in asset.dict().items():
            setattr(db_asset, key, value)
        db.commit()
        db.refresh(db_asset)
        return db_asset
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update asset: {str(e)}")

@app.delete("/assets/{asset_id}")
def delete_asset(
    asset_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id, models.Asset.user_id == uid).first()
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")
    try:
        db.delete(asset)
        db.commit()
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete asset: {str(e)}")

# --- Savings Records & Accounts ---

@app.post("/savings/", response_model=schemas.Saving)
def create_saving(
    saving: schemas.SavingCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    try:
        data = saving.dict()
        data["user_id"] = uid
        db_saving = models.Saving(**data)
        db.add(db_saving)
        db.commit()
        db.refresh(db_saving)
        return db_saving
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create saving: {str(e)}")

@app.get("/savings/", response_model=List[schemas.Saving])
def read_savings(
    skip: int = 0,
    limit: int = 100,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    return db.query(models.Saving).filter(models.Saving.user_id == uid).order_by(models.Saving.date.desc()).offset(skip).limit(limit).all()

@app.put("/savings/{saving_id}", response_model=schemas.Saving)
def update_saving(
    saving_id: int,
    saving: schemas.SavingCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    db_saving = db.query(models.Saving).filter(models.Saving.id == saving_id, models.Saving.user_id == uid).first()
    if db_saving is None:
        raise HTTPException(status_code=404, detail="Saving record not found")
    try:
        for key, value in saving.dict().items():
            setattr(db_saving, key, value)
        db.commit()
        db.refresh(db_saving)
        return db_saving
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update saving: {str(e)}")

@app.delete("/savings/{saving_id}")
def delete_saving(
    saving_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    saving = db.query(models.Saving).filter(models.Saving.id == saving_id, models.Saving.user_id == uid).first()
    if saving is None:
        raise HTTPException(status_code=404, detail="Saving record not found")
    try:
        db.delete(saving)
        db.commit()
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete saving: {str(e)}")

@app.post("/savings-accounts/", response_model=schemas.SavingsAccount)
def create_savings_account(
    account: schemas.SavingsAccountCreate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    existing = (
        db.query(models.SavingsAccount)
        .filter(models.SavingsAccount.user_id == uid, models.SavingsAccount.name == account.name)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Savings account with this name already exists")
    try:
        data = account.dict()
        data["user_id"] = uid
        db_account = models.SavingsAccount(**data)
        db.add(db_account)
        db.commit()
        db.refresh(db_account)
        return db_account
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create savings account: {str(e)}")

@app.get("/savings-accounts/", response_model=List[schemas.SavingsAccount])
def read_savings_accounts(
    skip: int = 0,
    limit: int = 100,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    return db.query(models.SavingsAccount).filter(models.SavingsAccount.user_id == uid).offset(skip).limit(limit).all()

@app.delete("/savings-accounts/{account_id}")
def delete_savings_account(
    account_id: int,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    account = db.query(models.SavingsAccount).filter(models.SavingsAccount.id == account_id, models.SavingsAccount.user_id == uid).first()
    if account is None:
        raise HTTPException(status_code=404, detail="Savings account not found")
    try:
        db.delete(account)
        db.commit()
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete savings account: {str(e)}")

# --- Demo & Seed Management ---

@app.post("/demo/seed")
def seed_demo_data(
    ledger_scope: Optional[str] = Query("personal"),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    scope = (ledger_scope or "personal").lower().strip()
    today = date.today()
    created_txs = 0

    if scope == "business":
        # Seed sample products if none exist
        existing_prods = (
            db.query(models.Product)
            .filter(
                models.Product.user_id == uid,
                models.Product.is_active == True,
                models.Product.item_type != "tool",
            )
            .all()
        )
        if not existing_prods:
            demo_products = [
                models.Product(user_id=uid, item_type="inventory", is_stock_item=True, sku="SSD-NVME-1TB", name="1TB NVMe Gen4 SSD Upgrade Kit", category="Parts & Materials", cost_price=52.00, selling_price=95.00, stock_quantity=14, reorder_threshold=5, description="High-speed M.2 SSD for laptop refurbishing"),
                models.Product(user_id=uid, item_type="inventory", is_stock_item=True, sku="BAT-TP-T480", name="Replacement ThinkPad Extended Battery", category="Parts & Materials", cost_price=28.50, selling_price=65.00, stock_quantity=8, reorder_threshold=4, description="72Wh external hot-swap Li-Ion battery"),
                models.Product(user_id=uid, item_type="inventory", is_stock_item=True, sku="CBL-USBC-100W", name="Braided 100W USB-C PD Workshop Cable", category="Accessories", cost_price=4.20, selling_price=15.00, stock_quantity=3, reorder_threshold=6, description="2-meter silicone braided power cable"),
                models.Product(user_id=uid, item_type="inventory", is_stock_item=False, sku="SYS-REFURB-OPT", name="Refurbished Mini Workstation PC", category="Systems", cost_price=135.00, selling_price=280.00, stock_quantity=1, reorder_threshold=0, description="Cleaned, repasted i5 micro desktop with 16GB RAM"),
            ]
            for p in demo_products:
                db.add(p)
            db.flush()
            existing_prods = demo_products

        existing_tools = (
            db.query(models.Product)
            .filter(
                models.Product.user_id == uid,
                models.Product.is_active == True,
                models.Product.item_type == "tool",
            )
            .all()
        )
        if not existing_tools:
            demo_tools = [
                models.Product(user_id=uid, item_type="tool", sku="TL-IFIXIT-PRO", name="iFixit Pro Tech Toolkit", category="Hand Tools", cost_price=74.95, selling_price=0.0, stock_quantity=1, reorder_threshold=0, tested_status="Working", source_location="Workbench", description="64-bit precision driver set, spudgers & anti-static wrist strap"),
                models.Product(user_id=uid, item_type="tool", sku="TL-HAKKO-888D", name="Hakko FX-888D Soldering Station", category="Soldering & Electronics", cost_price=119.00, selling_price=0.0, stock_quantity=1, reorder_threshold=0, tested_status="Working", source_location="Workbench", description="Digital 70W soldering station with brass tip cleaner"),
            ]
            for tl in demo_tools:
                db.add(tl)
            db.flush()

        customers = ["Walk-In Customer", "Rogue Valley Studio", "Local Dental Clinic", "Apex Design Co.", "Online Order"]
        vendors = ["DigiKey Electronics", "iFixit Wholesale", "Newegg Business", "USPS / PirateShip", "Municipal Power"]
        for day_offset in range(60, -1, -3):
            tx_date = today - timedelta(days=day_offset)
            # 1 sale and 1 operating or restock expense
            prod = random.choice(existing_prods)
            qty = random.choice([1, 1, 2])
            sale_tx = models.Transaction(
                user_id=uid,
                ledger_scope="business",
                transaction_type="sale",
                date=tx_date,
                description=f"Sold {prod.name} (x{qty})",
                amount=round(prod.selling_price * qty, 2),
                necessity=3,
                method="Credit Card",
                category="Sales Revenue",
                department="Auto-Allocated",
                user="Workshop",
                to_party="Business Checking",
                from_party=random.choice(customers),
                customer=random.choice(customers),
                invoice_ref=f"INV-{1000 + created_txs}",
                inventory_item_id=prod.id,
                inventory_quantity=qty,
                unit_cost_at_sale=prod.cost_price,
                notes="Seeded business sale transaction",
            )
            db.add(sale_tx)
            created_txs += 1

            exp_cat, exp_desc, exp_amt, dept = random.choice([
                ("Parts & Materials", "Bulk thermal pads & isopropyl alcohol", 42.50, "Parts & Materials"),
                ("Shipping & Packaging", "ESD anti-static bags & shipping boxes", 34.00, "Shipping & Packaging"),
                ("Workshop Tools", "Precision micro-soldering flux & tips", 29.95, "Equipment"),
                ("Operations", "Workshop fiber internet & cloud domain", 75.00, "Operations"),
            ])
            exp_tx = models.Transaction(
                user_id=uid,
                ledger_scope="business",
                transaction_type="expense",
                date=tx_date,
                description=exp_desc,
                amount=round(exp_amt * random.uniform(0.9, 1.1), 2),
                necessity=3,
                method="Debit Card",
                category=exp_cat,
                department=dept,
                user="Workshop",
                to_party=random.choice(vendors),
                from_party="Business Checking",
                invoice_ref=f"PO-{200 + created_txs}",
                notes="Seeded business expense",
            )
            db.add(exp_tx)
            created_txs += 1

        if db.query(models.Goal).filter(models.Goal.user_id == uid, models.Goal.ledger_scope == "business").count() == 0:
            for cat, amt in [
                ("Parts & Materials", 600.0),
                ("Shipping & Packaging", 200.0),
                ("Workshop Tools", 250.0),
                ("Operations", 350.0),
            ]:
                db.add(models.Goal(user_id=uid, ledger_scope="business", category=cat, amount=amt, period="month", user="Shared"))

        db.commit()
        return {"message": "Business demo data successfully seeded", "transactions_created": created_txs}

    sample_categories = [
        ("Groceries", ["Supermarket produce", "Weekly pantry staples", "Bakery and dairy", "Farmers market trip"], [45.20, 82.50, 115.00, 64.30], 4, "Credit Card"),
        ("Eat out", ["Coffee and pastry", "Lunch bistro", "Weekend pizza dinner", "Sushi takeaway"], [6.50, 14.80, 36.00, 48.50], 2, "Debit Card"),
        ("Fuel", ["Gas station refill", "Commuter fuel top-off"], [38.50, 46.20], 4, "Credit Card"),
        ("Living/Utilities", ["Apartment Rent", "Electric utility bill", "High-speed internet"], [1250.00, 78.40, 65.00], 5, "Bank Transfer"),
        ("Subscription", ["Cloud Backup Service", "Streaming Entertainment", "Music Streaming"], [9.99, 15.99, 10.99], 3, "Credit Card"),
        ("Fun", ["Board game purchase", "Museum exhibition tickets", "Cinema night"], [28.00, 32.00, 24.50], 2, "Credit Card"),
        ("Personal Care", ["Pharmacy essentials", "Haircut appointment"], [18.25, 35.00], 3, "Debit Card"),
        ("Income", ["Bi-weekly Paycheck", "Bi-weekly Paycheck", "Freelance Consulting"], [1850.00, 1850.00, 320.00], 5, "Bank Transfer")
    ]

    users = ["User 1", "User 2"]

    for day_offset in range(75, -1, -2):
        tx_date = today - timedelta(days=day_offset)
        for _ in range(random.choice([1, 1, 2])):
            cat_tuple = random.choice(sample_categories)
            cat_name = cat_tuple[0]
            desc = random.choice(cat_tuple[1])
            base_amt = random.choice(cat_tuple[2])
            amt = round(base_amt * random.uniform(0.9, 1.15), 2)
            necessity = cat_tuple[3]
            method = cat_tuple[4]
            user = random.choice(users) if cat_name != "Living/Utilities" else "Shared"

            tx = models.Transaction(
                user_id=uid,
                ledger_scope="personal",
                transaction_type="sale" if cat_name == "Income" else "expense",
                date=tx_date,
                description=desc,
                amount=amt,
                necessity=necessity,
                method=method,
                category=cat_name,
                user=user,
                notes="Sample seed record for demonstration"
            )
            db.add(tx)
            created_txs += 1

    if db.query(models.Goal).filter(models.Goal.user_id == uid, models.Goal.ledger_scope == "personal").count() == 0:
        demo_goals = [
            models.Goal(user_id=uid, ledger_scope="personal", category="Groceries, Fuel, Personal Care", amount=650.0, period="month", user="Shared"),
            models.Goal(user_id=uid, ledger_scope="personal", category="Eat out", amount=160.0, period="month", user="User 1"),
            models.Goal(user_id=uid, ledger_scope="personal", category="Fun", amount=120.0, period="month", user="User 2"),
            models.Goal(user_id=uid, ledger_scope="personal", category="Subscription", amount=50.0, period="month", user="Shared")
        ]
        for g in demo_goals:
            db.add(g)

    if db.query(models.Recurring).filter(models.Recurring.user_id == uid, models.Recurring.ledger_scope == "personal").count() == 0:
        demo_recurrings = [
            models.Recurring(user_id=uid, ledger_scope="personal", name="Apartment Rent", amount=1250.0, category="Living/Utilities", period="month", day="1st", notes="Primary housing"),
            models.Recurring(user_id=uid, ledger_scope="personal", name="High-speed Fiber Internet", amount=65.0, category="Living/Utilities", period="month", day="15th", notes="Home internet connection"),
            models.Recurring(user_id=uid, ledger_scope="personal", name="Streaming Entertainment", amount=15.99, category="Subscription", period="month", day="10th", notes="Family plan")
        ]
        for r in demo_recurrings:
            db.add(r)

    if db.query(models.Asset).filter(models.Asset.user_id == uid).count() == 0:
        demo_assets = [
            models.Asset(user_id=uid, name="Workstation PC", purchase_date=today - timedelta(days=360), purchase_price=1600.0, estimated_value=1150.0, description="Desktop computer setup", updated_at=today, user="User 1"),
            models.Asset(user_id=uid, name="Commuter Vehicle", purchase_date=today - timedelta(days=700), purchase_price=9500.0, estimated_value=7800.0, description="Reliable daily driver", updated_at=today, user="Shared")
        ]
        for a in demo_assets:
            db.add(a)

    db.commit()
    return {"message": "Demo data successfully seeded", "transactions_created": created_txs}

@app.post("/demo/reset")
def reset_demo_data(
    ledger_scope: Optional[str] = Query(None),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = user_id or "default"
    try:
        if ledger_scope:
            scope = ledger_scope.lower().strip()
            db.query(models.Transaction).filter(models.Transaction.user_id == uid, models.Transaction.ledger_scope == scope).delete()
            db.query(models.Goal).filter(models.Goal.user_id == uid, models.Goal.ledger_scope == scope).delete()
            db.query(models.Recurring).filter(models.Recurring.user_id == uid, models.Recurring.ledger_scope == scope).delete()
            if scope == "business":
                db.query(models.InventoryMovement).filter(models.InventoryMovement.user_id == uid).delete()
                db.query(models.Product).filter(models.Product.user_id == uid).delete()
        else:
            db.query(models.Transaction).filter(models.Transaction.user_id == uid).delete()
            db.query(models.Goal).filter(models.Goal.user_id == uid).delete()
            db.query(models.Recurring).filter(models.Recurring.user_id == uid).delete()
            db.query(models.Asset).filter(models.Asset.user_id == uid).delete()
            db.query(models.Saving).filter(models.Saving.user_id == uid).delete()
            db.query(models.InventoryMovement).filter(models.InventoryMovement.user_id == uid).delete()
            db.query(models.Product).filter(models.Product.user_id == uid).delete()
        db.commit()
        return {"message": "Database reset successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database reset failed: {str(e)}")

# --- Workshop Dispatches Subscription Endpoint ---

@app.post("/dispatches/subscribe")
def subscribe_dispatches(req: schemas.DispatchSubscribeRequest):
    email = req.email.strip().lower()
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="A valid email address is required.")

    import urllib.request
    import urllib.error

    api_url = os.getenv("SERPILAS_API_URL", "http://serpilas-account-api:3029").rstrip("/")
    internal_secret = os.getenv("SERPILAS_INTERNAL_SECRET", "").strip()
    if not internal_secret:
        raise HTTPException(status_code=503, detail="Serpilas account service is not configured.")

    payload = json.dumps({
        "clerk_id": f"sub_{int(datetime.datetime.utcnow().timestamp())}",
        "email": email,
        "first_name": req.first_name,
        "newsletter_opt_in": True,
    }).encode("utf-8")

    request = urllib.request.Request(
        f"{api_url}/api/internal/users/mirror",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "X-Serpilas-Internal-Secret": internal_secret,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as resp:
            if resp.status >= 400:
                raise HTTPException(status_code=502, detail="Account registry rejected subscription.")
        return {"ok": True, "message": "Successfully subscribed to Serpilas Workshop Dispatches."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to record subscription: {str(e)}")

# --- Nextcloud WebDAV Integration Endpoints ---

def _require_nextcloud_uid(user_id: Optional[str]) -> str:
    if not user_id and os.environ.get("CLERK_JWKS_URL"):
        raise HTTPException(status_code=401, detail="Sign in is required to use Nextcloud integration.")
    return user_id or "default"

def _get_saved_nextcloud_creds(db: Session, uid: str) -> tuple[str, str, str, str]:
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if not setting or not setting.nextcloud_url or not setting.nextcloud_username or not setting.nextcloud_token:
        raise HTTPException(status_code=400, detail="Nextcloud is not configured yet. Add your Nextcloud server URL, username, and App Password in Settings.")
    try:
        plain_token = nc_service.decrypt_token(setting.nextcloud_token)
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
    if not plain_token:
        raise HTTPException(status_code=400, detail="Nextcloud App Password is missing. Re-save it in Settings.")
    folder = setting.nextcloud_receipts_folder or "/BudgetStar/Receipts"
    return setting.nextcloud_url, setting.nextcloud_username, plain_token, folder

@app.get("/nextcloud/config")
def get_nextcloud_config(user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    if not user_id and os.environ.get("CLERK_JWKS_URL"):
        return {
            "authenticated": False,
            "configured": False,
            "url": "",
            "username": "",
            "receipts_folder": "/BudgetStar/Receipts",
            "has_token": False,
        }
    uid = user_id or "default"
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    url = (setting.nextcloud_url or "") if setting else ""
    username = (setting.nextcloud_username or "") if setting else ""
    has_token = bool(setting and setting.nextcloud_token)
    folder = (setting.nextcloud_receipts_folder or "/BudgetStar/Receipts") if setting else "/BudgetStar/Receipts"
    return {
        "authenticated": True,
        "configured": bool(url and username and has_token),
        "url": url,
        "username": username,
        "receipts_folder": folder,
        "has_token": has_token,
    }

@app.put("/nextcloud/config")
def update_nextcloud_config(
    req: schemas.NextcloudConfigUpdate,
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    try:
        clean_url = nc_service.normalize_nextcloud_url(req.url)
        clean_folder = nc_service.normalize_dav_path(req.receipts_folder, default="/BudgetStar/Receipts")
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    clean_user = (req.username or "").strip()
    if not clean_user:
        raise HTTPException(status_code=400, detail="Nextcloud username is required.")

    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if not setting:
        setting = models.UserSettings(user_id=uid, settings_json="{}")
        db.add(setting)

    setting.nextcloud_url = clean_url
    setting.nextcloud_username = clean_user
    setting.nextcloud_receipts_folder = clean_folder
    if req.clear_token:
        setting.nextcloud_token = None
    elif req.token is not None and req.token.strip():
        setting.nextcloud_token = nc_service.encrypt_token(req.token.strip())
    setting.updated_at = datetime.datetime.utcnow()

    db.commit()
    db.refresh(setting)
    has_token = bool(setting.nextcloud_token)
    return {
        "ok": True,
        "configured": bool(setting.nextcloud_url and setting.nextcloud_username and has_token),
        "url": setting.nextcloud_url,
        "username": setting.nextcloud_username,
        "receipts_folder": setting.nextcloud_receipts_folder,
        "has_token": has_token,
    }

@app.delete("/nextcloud/config")
def disconnect_nextcloud_config(
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if setting:
        setting.nextcloud_url = None
        setting.nextcloud_username = None
        setting.nextcloud_token = None
        setting.nextcloud_receipts_folder = "/BudgetStar/Receipts"
        setting.updated_at = datetime.datetime.utcnow()
        db.commit()
    return {
        "ok": True,
        "configured": False,
        "url": "",
        "username": "",
        "receipts_folder": "/BudgetStar/Receipts",
        "has_token": False,
    }

@app.post("/nextcloud/test")
def test_nextcloud_connection(
    req: Optional[schemas.NextcloudTestRequest] = Body(default=None),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()

    url = (req.url if req and req.url else None) or (setting.nextcloud_url if setting else None)
    username = (req.username if req and req.username else None) or (setting.nextcloud_username if setting else None)
    folder = (req.receipts_folder if req and req.receipts_folder else None) or (setting.nextcloud_receipts_folder if setting else "/BudgetStar/Receipts")
    create_folder = req.create_folder if req is not None else True

    raw_token = (req.token.strip() if (req and req.token and req.token.strip()) else None)
    if not raw_token and setting and setting.nextcloud_token:
        try:
            raw_token = nc_service.decrypt_token(setting.nextcloud_token)
        except nc_service.NextcloudError as exc:
            raise HTTPException(status_code=exc.status_code, detail=exc.message)

    if not url or not username or not raw_token:
        raise HTTPException(status_code=400, detail="Server URL, username, and App Password are required to test Nextcloud.")

    try:
        return nc_service.test_connection(url, username, raw_token, receipts_folder=folder, create_folder=create_folder)
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

@app.get("/nextcloud/files")
def list_nextcloud_files(
    path: Optional[str] = Query(default=None),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    url, username, token, default_folder = _get_saved_nextcloud_creds(db, uid)
    target_path = path if (path is not None and path.strip() != "") else default_folder
    try:
        if target_path == default_folder:
            nc_service.ensure_folder(url, username, token, default_folder)
        return nc_service.list_files(url, username, token, target_path)
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

@app.post("/nextcloud/upload")
async def upload_to_nextcloud(
    file: UploadFile = File(...),
    folder: Optional[str] = Form(default=None),
    prefix: Optional[str] = Form(default=None),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    url, username, token, default_folder = _get_saved_nextcloud_creds(db, uid)
    target_folder = folder.strip() if (folder and folder.strip()) else default_folder

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > nc_service.MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds the 20 MB upload limit.")

    orig_name = file.filename or "receipt"
    if prefix and prefix.strip():
        clean_prefix = nc_service.sanitize_filename(prefix.strip())[:60]
        clean_orig = nc_service.sanitize_filename(orig_name)
        filename = f"{clean_prefix}_{clean_orig}" if clean_prefix else clean_orig
    else:
        filename = nc_service.sanitize_filename(orig_name)

    try:
        return nc_service.upload_file(
            url,
            username,
            token,
            target_folder,
            filename,
            content,
            content_type=file.content_type or "application/octet-stream",
        )
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

@app.get("/nextcloud/preview")
def preview_nextcloud_file(
    path: str = Query(...),
    download: bool = Query(default=False),
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    url, username, token, _ = _get_saved_nextcloud_creds(db, uid)
    try:
        data, content_type, filename = nc_service.download_file(url, username, token, path)
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    safe_inline_types = {"image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "text/plain"}
    disposition = "attachment" if (download or content_type.lower() not in safe_inline_types) else "inline"
    safe_dl_name = nc_service.sanitize_filename(filename)
    return Response(
        content=data,
        media_type=content_type if disposition == "inline" else "application/octet-stream",
        headers={
            "Content-Disposition": f'{disposition}; filename="{safe_dl_name}"',
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=60",
        },
    )

def _serialize_export_row(obj):
    d = {}
    for col in obj.__table__.columns:
        if col.name in ("user_id", "nextcloud_token"):
            continue
        val = getattr(obj, col.name)
        if isinstance(val, (datetime.date, datetime.datetime)):
            d[col.name] = val.isoformat()
        else:
            d[col.name] = val
    return d


def _build_user_export_payload(db: Session, uid: str) -> dict:
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    settings_dict = None
    if setting and setting.settings_json:
        try:
            settings_dict = json.loads(setting.settings_json)
            if isinstance(settings_dict, dict):
                settings_dict.pop("nextcloudToken", None)
        except Exception:
            settings_dict = None

    txs = [_serialize_export_row(r) for r in db.query(models.Transaction).filter(models.Transaction.user_id == uid).all()]
    prods = [_serialize_export_row(r) for r in db.query(models.Product).filter(models.Product.user_id == uid).all()]
    movements = [_serialize_export_row(r) for r in db.query(models.InventoryMovement).filter(models.InventoryMovement.user_id == uid).all()]
    goals = [_serialize_export_row(r) for r in db.query(models.Goal).filter(models.Goal.user_id == uid).all()]
    recs = [_serialize_export_row(r) for r in db.query(models.Recurring).filter(models.Recurring.user_id == uid).all()]
    assets = [_serialize_export_row(r) for r in db.query(models.Asset).filter(models.Asset.user_id == uid).all()]
    savings = [_serialize_export_row(r) for r in db.query(models.Saving).filter(models.Saving.user_id == uid).all()]
    sav_accts = [_serialize_export_row(r) for r in db.query(models.SavingsAccount).filter(models.SavingsAccount.user_id == uid).all()]

    return {
        "exported_at": datetime.datetime.utcnow().isoformat() + "Z",
        "app": "BudgetStar",
        "settings": settings_dict,
        "transactions": txs,
        "products": prods,
        "inventory_movements": movements,
        "goals": goals,
        "recurrings": recs,
        "assets": assets,
        "savings": savings,
        "savings_accounts": sav_accts,
    }


def _require_internal_serpilas_secret(request: Request):
    expected = os.getenv("SERPILAS_INTERNAL_SECRET", "").strip()
    if not expected:
        raise HTTPException(status_code=503, detail="Internal service secret is not configured.")
    provided = request.headers.get("X-Serpilas-Internal-Secret", "").strip()
    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(status_code=403, detail="Invalid internal service credentials.")


@app.get("/internal/user-export")
def internal_export_user_data(
    request: Request,
    clerk_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    _require_internal_serpilas_secret(request)
    uid = (request.headers.get("X-Clerk-User-Id") or clerk_id or "").strip()
    if not uid:
        raise HTTPException(status_code=400, detail="Missing clerk_id")
    return _build_user_export_payload(db, uid)


@app.delete("/internal/user-data")
def internal_delete_user_data(
    request: Request,
    clerk_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    _require_internal_serpilas_secret(request)
    uid = (request.headers.get("X-Clerk-User-Id") or clerk_id or "").strip()
    if not uid:
        raise HTTPException(status_code=400, detail="Missing clerk_id")
    deleted = {
        "inventory_movements": db.query(models.InventoryMovement).filter(models.InventoryMovement.user_id == uid).delete(synchronize_session=False),
        "transactions": db.query(models.Transaction).filter(models.Transaction.user_id == uid).delete(synchronize_session=False),
        "products": db.query(models.Product).filter(models.Product.user_id == uid).delete(synchronize_session=False),
        "goals": db.query(models.Goal).filter(models.Goal.user_id == uid).delete(synchronize_session=False),
        "recurrings": db.query(models.Recurring).filter(models.Recurring.user_id == uid).delete(synchronize_session=False),
        "assets": db.query(models.Asset).filter(models.Asset.user_id == uid).delete(synchronize_session=False),
        "savings": db.query(models.Saving).filter(models.Saving.user_id == uid).delete(synchronize_session=False),
        "savings_accounts": db.query(models.SavingsAccount).filter(models.SavingsAccount.user_id == uid).delete(synchronize_session=False),
        "user_settings": db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).delete(synchronize_session=False),
    }
    db.commit()
    return {"ok": True, "app": "budgetstar", "clerk_id": uid, "deleted": deleted}


@app.post("/nextcloud/backup")
def backup_database_to_nextcloud(
    user_id: Optional[str] = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = _require_nextcloud_uid(user_id)
    url, username, token, default_folder = _get_saved_nextcloud_creds(db, uid)

    backup_payload = _build_user_export_payload(db, uid)
    txs = backup_payload["transactions"]
    prods = backup_payload["products"]
    goals = backup_payload["goals"]
    recs = backup_payload["recurrings"]
    assets = backup_payload["assets"]
    savings = backup_payload["savings"]
    backup_bytes = json.dumps(backup_payload, indent=2).encode("utf-8")
    ts = datetime.datetime.utcnow().strftime("%Y-%m-%d_%H%M%S")
    backup_folder = f"{default_folder.rstrip('/')}/Backups"
    filename = f"budgetstar-backup-{ts}.json"

    try:
        res = nc_service.upload_file(
            url,
            username,
            token,
            backup_folder,
            filename,
            backup_bytes,
            content_type="application/json",
        )
    except nc_service.NextcloudError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    return {
        **res,
        "counts": {
            "transactions": len(txs),
            "products": len(prods),
            "goals": len(goals),
            "recurrings": len(recs),
            "assets": len(assets),
            "savings": len(savings),
        },
    }
