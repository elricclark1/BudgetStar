from sqlalchemy import Column, Integer, String, Float, Date, CheckConstraint, Boolean, UniqueConstraint, DateTime, Text, ForeignKey
import datetime
from database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
    ledger_scope = Column(String, index=True, nullable=False, default="personal") # 'personal' or 'business'
    date = Column(Date, nullable=False)
    description = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    necessity = Column(Integer, CheckConstraint('necessity >= 1 AND necessity <= 5'), nullable=False, default=3)
    method = Column(String, nullable=False, default="Credit Card")
    category = Column(String, nullable=False, default="Miscellaneous")
    user = Column(String, nullable=False, default="User 1")
    tag = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    is_reimbursed = Column(Boolean, nullable=False, default=False)
    reimbursement_amount = Column(Float, nullable=False, default=0.0)
    # Business Mode & Inventory linkage fields
    transaction_type = Column(String, nullable=False, default="expense") # 'expense', 'sale', 'restock', 'pay_employee', 'owner_draw', 'transfer'
    to_party = Column(String, nullable=True)
    from_party = Column(String, nullable=True)
    customer = Column(String, nullable=True)
    invoice_ref = Column(String, nullable=True)
    department = Column(String, nullable=True)
    miles = Column(Float, nullable=False, default=0.0)
    location = Column(String, nullable=True) # e.g. Facebook Marketplace, Craigslist, eBay, Best Buy
    inventory_item_id = Column(Integer, ForeignKey("products.id"), index=True, nullable=True)
    inventory_quantity = Column(Integer, nullable=False, default=0)
    unit_cost_at_sale = Column(Float, nullable=False, default=0.0)
    nextcloud_file_path = Column(String, nullable=True)
    nextcloud_file_url = Column(String, nullable=True)
    pool_allocations = Column(Text, nullable=True) # JSON snapshot of {poolName: dollarAmount} at time of sale
    split_group_id = Column(String, index=True, nullable=True) # Links child rows belonging to the same split receipt

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=False, default="default")
    item_type = Column(String, index=True, nullable=False, default="inventory") # 'inventory' or 'tool'
    sku = Column(String, index=True, nullable=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String, nullable=False, default="General")
    cost_price = Column(Float, nullable=False, default=0.0)
    selling_price = Column(Float, nullable=False, default=0.0)
    stock_quantity = Column(Integer, nullable=False, default=0)
    reorder_threshold = Column(Integer, nullable=False, default=5)
    is_stock_item = Column(Boolean, nullable=False, default=False) # False = one-off item, True = restockable stock item
    tested_status = Column(String, nullable=False, default="Untested") # 'Works', 'Untested', 'Needs Repair', 'For Parts'
    source_location = Column(String, nullable=True) # e.g. Helaman, Shady Cove, Ashland, Yard Sale
    listing_channel = Column(String, nullable=True) # e.g. Facebook Marketplace, eBay, Inventory
    image_url = Column(String, nullable=True)
    nextcloud_folder_path = Column(String, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class InventoryMovement(Base):
    __tablename__ = "inventory_movements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=False, default="default")
    product_id = Column(Integer, ForeignKey("products.id"), index=True, nullable=False)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), index=True, nullable=True)
    change_delta = Column(Integer, nullable=False)
    reason = Column(String, nullable=False) # 'sale', 'restock', 'manual_adjustment', 'reversal'
    notes = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

class Saving(Base):
    __tablename__ = "savings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
    date = Column(Date, nullable=False)
    amount = Column(Float, nullable=False)
    notes = Column(String, nullable=True)
    user = Column(String, nullable=False, default="User 1")
    account_name = Column(String, nullable=False, default="Emergency Fund")

class SavingsAccount(Base):
    __tablename__ = "savings_accounts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
    name = Column(String, nullable=False, index=True)
    user = Column(String, nullable=False, default="User 1")

    __table_args__ = (
        UniqueConstraint('user_id', 'name', name='uix_user_account_name'),
    )

class Goal(Base):
    __tablename__ = "goals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
    ledger_scope = Column(String, index=True, nullable=False, default="personal") # 'personal' or 'business'
    category = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    period = Column(String, nullable=False, default="month") # 'week' or 'month'
    user = Column(String, nullable=False, default="Shared")
    next_amount = Column(Float, nullable=True)
    effective_month = Column(String, nullable=True) # e.g. '2026-11'

class Recurring(Base):
    __tablename__ = "recurrings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
    ledger_scope = Column(String, index=True, nullable=False, default="personal") # 'personal' or 'business'
    name = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False)
    period = Column(String, nullable=False, default="month") # 'month', 'year', 'week'
    notes = Column(String, nullable=True)
    day = Column(String, nullable=True)
    method = Column(String, nullable=True, default="Cash")
    auto_log = Column(Boolean, nullable=False, default=True)
    auto_log_start = Column(String, nullable=True)
    last_logged_date = Column(String, nullable=True)
    user = Column(String, nullable=False, default="User 1")

class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
    name = Column(String, nullable=False)
    purchase_date = Column(Date, nullable=False)
    purchase_price = Column(Float, nullable=False)
    estimated_value = Column(Float, nullable=False)
    description = Column(String, nullable=True)
    updated_at = Column(Date, nullable=False)
    user = Column(String, nullable=True, default="User 1")

class UserSettings(Base):
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, unique=True, index=True, nullable=False, default="default")
    settings_json = Column(Text, nullable=False, default="{}")
    app_mode = Column(String, nullable=False, default="personal")
    business_name = Column(String, nullable=True)
    departments = Column(Text, nullable=True)
    nextcloud_url = Column(String, nullable=True)
    nextcloud_username = Column(String, nullable=True)
    nextcloud_token = Column(String, nullable=True)
    nextcloud_receipts_folder = Column(String, nullable=True, default="/Receipts")
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
