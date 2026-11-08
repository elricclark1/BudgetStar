import os
import datetime
import random
import json
from fastapi import FastAPI, Depends, HTTPException, Query, Body, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
import models, schemas
import auth
from auth import get_current_user_id, verify_storage_quota
from database import SessionLocal, engine
from fastapi.middleware.cors import CORSMiddleware
from datetime import date, timedelta

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="BudgetStar API",
    version="2.2.4",
    description="Clean, open-source personal finance, budgeting, and asset tracking API."
)

def run_schema_migrations():
    """Ensure all required columns and indices exist on SQLite tables before any ORM operations."""
    try:
        with engine.connect() as conn:
            # 1. user_id across all tables
            tables = ['transactions', 'savings', 'savings_accounts', 'goals', 'recurrings', 'assets']
            for table in tables:
                cols = [row[1] for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()]
                if cols and "user_id" not in cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN user_id VARCHAR DEFAULT 'default'"))
                    conn.execute(text(f"CREATE INDEX IF NOT EXISTS ix_{table}_user_id ON {table} (user_id)"))

            # 2. Recurrings table columns
            rec_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(recurrings)")).fetchall()]
            if rec_cols:
                if "user" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN user VARCHAR DEFAULT 'User 1'"))
                if "notes" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN notes VARCHAR"))
                if "day" not in rec_cols:
                    conn.execute(text("ALTER TABLE recurrings ADD COLUMN day VARCHAR"))

            # 3. Transactions table columns
            tx_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(transactions)")).fetchall()]
            if tx_cols:
                if "is_reimbursed" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN is_reimbursed BOOLEAN DEFAULT 0"))
                if "reimbursement_amount" not in tx_cols:
                    conn.execute(text("ALTER TABLE transactions ADD COLUMN reimbursement_amount FLOAT DEFAULT 0.0"))

            # 4. Assets table columns
            asset_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(assets)")).fetchall()]
            if asset_cols:
                if "user" not in asset_cols:
                    conn.execute(text("ALTER TABLE assets ADD COLUMN user VARCHAR DEFAULT 'User 1'"))

            # 5. Goals table columns
            goal_cols = [row[1] for row in conn.execute(text("PRAGMA table_info(goals)")).fetchall()]
            if goal_cols:
                if "next_amount" not in goal_cols:
                    conn.execute(text("ALTER TABLE goals ADD COLUMN next_amount FLOAT"))
                if "effective_month" not in goal_cols:
                    conn.execute(text("ALTER TABLE goals ADD COLUMN effective_month VARCHAR"))

            # 6. User settings table
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS user_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id VARCHAR UNIQUE,
                    settings_json TEXT NOT NULL DEFAULT '{}',
                    updated_at TIMESTAMP
                )
            """))
            conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_user_settings_user_id ON user_settings (user_id)"))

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
    return {"status": "ok", "app": "BudgetStar", "version": "2.2.4"}

# --- User Settings & UI Preferences ---

@app.get("/settings/")
def get_user_settings(user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if not setting or not setting.settings_json:
        return {}
    try:
        return json.loads(setting.settings_json)
    except Exception:
        return {}

@app.put("/settings/")
def update_user_settings(payload: dict = Body(...), user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    payload_str = json.dumps(payload)
    verify_storage_quota(db, uid, incoming_bytes=len(payload_str.encode('utf-8')))
    setting = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
    if not setting:
        setting = models.UserSettings(user_id=uid, settings_json=payload_str)
        db.add(setting)
    else:
        setting.settings_json = payload_str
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

# --- Transactions ---

@app.post("/transactions/", response_model=schemas.Transaction)
def create_transaction(transaction: schemas.TransactionCreate, user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    verify_storage_quota(db, uid, incoming_bytes=256)
    try:
        data = transaction.dict()
        data["user_id"] = uid
        db_transaction = models.Transaction(**data)
        db.add(db_transaction)
        db.commit()
        db.refresh(db_transaction)
        return db_transaction
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create transaction: {str(e)}")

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
            db_transaction = models.Transaction(**data)
            db.add(db_transaction)
        db.commit()
        return {"ok": True, "count": len(req.transactions), "mode": req.mode}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Bulk import failed: {str(e)}")

@app.post("/backup/restore")
def restore_backup(backup: schemas.BackupRestoreRequest, user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    incoming_bytes = len(str(backup.dict()))
    verify_storage_quota(db, uid, incoming_bytes=incoming_bytes)
    try:
        if backup.transactions is not None:
            db.query(models.Transaction).filter(models.Transaction.user_id == uid).delete()
            for t in backup.transactions:
                d = t.dict()
                d["user_id"] = uid
                db.add(models.Transaction(**d))
        if backup.goals is not None:
            db.query(models.Goal).filter(models.Goal.user_id == uid).delete()
            for g in backup.goals:
                g_data = g.dict()
                g_data["user_id"] = uid
                if isinstance(g_data.get("category"), list):
                    g_data["category"] = ", ".join(str(c).strip() for c in g_data["category"] if str(c).strip())
                db.add(models.Goal(**g_data))
        if backup.recurrings is not None:
            db.query(models.Recurring).filter(models.Recurring.user_id == uid).delete()
            for r in backup.recurrings:
                d = r.dict()
                d["user_id"] = uid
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
def read_transactions(skip: int = 0, limit: int = 10000, user_id: Optional[str] = Depends(get_current_user_id), db: Session = Depends(get_db)):
    uid = user_id or "default"
    return db.query(models.Transaction).filter(models.Transaction.user_id == uid).order_by(models.Transaction.date.desc()).offset(skip).limit(limit).all()

@app.get("/transactions/summary")
def get_summary(start_date: Optional[date] = Query(None), end_date: Optional[date] = Query(None), db: Session = Depends(get_db)):
    query = db.query(models.Transaction)
    if start_date:
        query = query.filter(models.Transaction.date >= start_date)
    if end_date:
        query = query.filter(models.Transaction.date <= end_date)
    
    transactions = query.all()
    total_spent = sum(t.amount - (t.reimbursement_amount or 0.0) for t in transactions if (t.category or '').lower() != 'income')
    return {"total_spent": total_spent, "count": len(transactions)}

@app.put("/transactions/{transaction_id}", response_model=schemas.Transaction)
def update_transaction(transaction_id: int, transaction: schemas.TransactionUpdate, db: Session = Depends(get_db)):
    db_transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if db_transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    try:
        update_data = transaction.dict(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_transaction, key, value)

        db.commit()
        db.refresh(db_transaction)
        return db_transaction
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update transaction: {str(e)}")

@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: int, db: Session = Depends(get_db)):
    transaction = db.query(models.Transaction).filter(models.Transaction.id == transaction_id).first()
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    try:
        db.delete(transaction)
        db.commit()
        return {"ok": True}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete transaction: {str(e)}")

# --- Goals ---

@app.post("/goals/", response_model=schemas.Goal)
def create_goal(goal: schemas.GoalCreate, db: Session = Depends(get_db)):
    try:
        goal_data = goal.dict()
        if isinstance(goal_data.get("category"), list):
            goal_data["category"] = ", ".join(str(c).strip() for c in goal_data["category"] if str(c).strip())
        
        # Duplicate validation: check if goal for category/user already exists
        user_str = (goal_data.get("user") or "Shared").strip().lower()
        cat_str = goal_data.get("category") or ""
        norm_incoming = ", ".join(sorted([c.strip().lower() for c in cat_str.split(",") if c.strip()]))

        for eg in db.query(models.Goal).all():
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
def read_goals(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    goals = db.query(models.Goal).all()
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

    # Sort with Shared/Both first or alphabetically by user
    goals.sort(key=lambda g: ((g.user or "Shared").lower() not in ["shared", "both"], (g.user or "").lower(), g.id or 0))
    return goals[skip : skip + limit]

@app.put("/goals/{goal_id}", response_model=schemas.Goal)
def update_goal(goal_id: int, goal: schemas.GoalCreate, db: Session = Depends(get_db)):
    db_goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if db_goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    try:
        goal_data = goal.dict()
        if isinstance(goal_data.get("category"), list):
            goal_data["category"] = ", ".join(str(c).strip() for c in goal_data["category"] if str(c).strip())
        
        # Duplicate validation: check if updating category/user conflicts with another existing goal
        user_str = (goal_data.get("user") or db_goal.user or "Shared").strip().lower()
        cat_str = goal_data.get("category") or db_goal.category or ""
        norm_incoming = ", ".join(sorted([c.strip().lower() for c in cat_str.split(",") if c.strip()]))

        for eg in db.query(models.Goal).filter(models.Goal.id != goal_id).all():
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
def delete_goal(goal_id: int, db: Session = Depends(get_db)):
    goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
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
def create_recurring(recurring: schemas.RecurringCreate, db: Session = Depends(get_db)):
    try:
        db_recurring = models.Recurring(**recurring.dict())
        db.add(db_recurring)
        db.commit()
        db.refresh(db_recurring)
        return db_recurring
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create recurring: {str(e)}")

@app.get("/recurrings/", response_model=List[schemas.Recurring])
def read_recurrings(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.Recurring).offset(skip).limit(limit).all()

@app.put("/recurrings/{recurring_id}", response_model=schemas.Recurring)
def update_recurring(recurring_id: int, recurring: schemas.RecurringCreate, db: Session = Depends(get_db)):
    db_recurring = db.query(models.Recurring).filter(models.Recurring.id == recurring_id).first()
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
def delete_recurring(recurring_id: int, db: Session = Depends(get_db)):
    recurring = db.query(models.Recurring).filter(models.Recurring.id == recurring_id).first()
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
def create_asset(asset: schemas.AssetCreate, db: Session = Depends(get_db)):
    try:
        db_asset = models.Asset(**asset.dict())
        db.add(db_asset)
        db.commit()
        db.refresh(db_asset)
        return db_asset
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create asset: {str(e)}")

@app.get("/assets/", response_model=List[schemas.Asset])
def read_assets(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.Asset).offset(skip).limit(limit).all()

@app.put("/assets/{asset_id}", response_model=schemas.Asset)
def update_asset(asset_id: int, asset: schemas.AssetCreate, db: Session = Depends(get_db)):
    db_asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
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
def delete_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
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
def create_saving(saving: schemas.SavingCreate, db: Session = Depends(get_db)):
    try:
        db_saving = models.Saving(**saving.dict())
        db.add(db_saving)
        db.commit()
        db.refresh(db_saving)
        return db_saving
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create saving: {str(e)}")

@app.get("/savings/", response_model=List[schemas.Saving])
def read_savings(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.Saving).order_by(models.Saving.date.desc()).offset(skip).limit(limit).all()

@app.put("/savings/{saving_id}", response_model=schemas.Saving)
def update_saving(saving_id: int, saving: schemas.SavingCreate, db: Session = Depends(get_db)):
    db_saving = db.query(models.Saving).filter(models.Saving.id == saving_id).first()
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
def delete_saving(saving_id: int, db: Session = Depends(get_db)):
    saving = db.query(models.Saving).filter(models.Saving.id == saving_id).first()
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
def create_savings_account(account: schemas.SavingsAccountCreate, db: Session = Depends(get_db)):
    existing = db.query(models.SavingsAccount).filter(models.SavingsAccount.name == account.name).first()
    if existing:
         raise HTTPException(status_code=400, detail="Savings account with this name already exists")
    try:
        db_account = models.SavingsAccount(**account.dict())
        db.add(db_account)
        db.commit()
        db.refresh(db_account)
        return db_account
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create savings account: {str(e)}")

@app.get("/savings-accounts/", response_model=List[schemas.SavingsAccount])
def read_savings_accounts(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.SavingsAccount).offset(skip).limit(limit).all()

@app.delete("/savings-accounts/{account_id}")
def delete_savings_account(account_id: int, db: Session = Depends(get_db)):
    account = db.query(models.SavingsAccount).filter(models.SavingsAccount.id == account_id).first()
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
def seed_demo_data(db: Session = Depends(get_db)):
    today = date.today()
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
    created_txs = 0

    # Generate transactions spread over the past 75 days
    for day_offset in range(75, -1, -2):
        tx_date = today - timedelta(days=day_offset)
        # Select 1 to 3 items on this day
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

    # Seed Sample Goals if empty
    if db.query(models.Goal).count() == 0:
        demo_goals = [
            models.Goal(category="Groceries, Fuel, Personal Care", amount=650.0, period="month", user="Shared"),
            models.Goal(category="Eat out", amount=160.0, period="month", user="User 1"),
            models.Goal(category="Fun", amount=120.0, period="month", user="User 2"),
            models.Goal(category="Subscription", amount=50.0, period="month", user="Shared")
        ]
        for g in demo_goals:
            db.add(g)

    # Seed Sample Recurrings if empty
    if db.query(models.Recurring).count() == 0:
        demo_recurrings = [
            models.Recurring(name="Apartment Rent", amount=1250.0, category="Living/Utilities", period="month", day="1st", notes="Primary housing"),
            models.Recurring(name="High-speed Fiber Internet", amount=65.0, category="Living/Utilities", period="month", day="15th", notes="Home internet connection"),
            models.Recurring(name="Streaming Entertainment", amount=15.99, category="Subscription", period="month", day="10th", notes="Family plan")
        ]
        for r in demo_recurrings:
            db.add(r)

    # Seed Sample Assets if empty
    if db.query(models.Asset).count() == 0:
        demo_assets = [
            models.Asset(name="Workstation PC", purchase_date=today - timedelta(days=360), purchase_price=1600.0, estimated_value=1150.0, description="Desktop computer setup", updated_at=today, user="User 1"),
            models.Asset(name="Commuter Vehicle", purchase_date=today - timedelta(days=700), purchase_price=9500.0, estimated_value=7800.0, description="Reliable daily driver", updated_at=today, user="Shared")
        ]
        for a in demo_assets:
            db.add(a)

    db.commit()
    return {"message": "Demo data successfully seeded", "transactions_created": created_txs}

@app.post("/demo/reset")
def reset_demo_data(db: Session = Depends(get_db)):
    try:
        db.query(models.Transaction).delete()
        db.query(models.Goal).delete()
        db.query(models.Recurring).delete()
        db.query(models.Asset).delete()
        db.query(models.Saving).delete()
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
    
    auth_db_path = "/app/auth_data/users.db"
    import os
    import sqlite3
    from datetime import datetime
    try:
        os.makedirs(os.path.dirname(auth_db_path), exist_ok=True)
        conn = sqlite3.connect(auth_db_path)
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                clerk_id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                first_name TEXT,
                newsletter_opt_in BOOLEAN DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        now = datetime.utcnow().isoformat()
        clerk_id = f"sub_{int(datetime.utcnow().timestamp())}"
        cursor.execute("""
            INSERT INTO users (clerk_id, email, first_name, newsletter_opt_in, created_at, updated_at)
            VALUES (?, ?, ?, 1, ?, ?)
            ON CONFLICT(email) DO UPDATE SET
                newsletter_opt_in = 1,
                updated_at = excluded.updated_at;
        """, (clerk_id, email, req.first_name, now, now))
        conn.commit()
        conn.close()
        return {"ok": True, "message": "Successfully subscribed to Serpilas Workshop Dispatches."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to record subscription: {str(e)}")
