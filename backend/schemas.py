import datetime
from pydantic import BaseModel
from typing import Optional, List, Union

class TransactionBase(BaseModel):
    date: datetime.date
    description: str
    amount: float
    necessity: int = 3
    method: str = ""
    category: str = "Miscellaneous"
    user: str = "User 1"
    tag: Optional[str] = None
    notes: Optional[str] = None
    is_reimbursed: bool = False
    reimbursement_amount: float = 0.0
    ledger_scope: str = "personal" # 'personal' or 'business'
    transaction_type: str = "expense" # 'expense', 'sale', 'restock', 'pay_employee', 'owner_draw', 'transfer'
    to_party: Optional[str] = None
    from_party: Optional[str] = None
    customer: Optional[str] = None
    invoice_ref: Optional[str] = None
    department: Optional[str] = None
    miles: float = 0.0
    location: Optional[str] = None
    inventory_item_id: Optional[int] = None
    inventory_quantity: int = 0
    unit_cost_at_sale: float = 0.0
    nextcloud_file_path: Optional[str] = None
    nextcloud_file_url: Optional[str] = None
    pool_allocations: Optional[str] = None
    split_group_id: Optional[str] = None

class TransactionCreate(TransactionBase):
    pass

class TransactionUpdate(BaseModel):
    date: Optional[datetime.date] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    necessity: Optional[int] = None
    method: Optional[str] = None
    category: Optional[str] = None
    user: Optional[str] = None
    tag: Optional[str] = None
    notes: Optional[str] = None
    is_reimbursed: Optional[bool] = None
    reimbursement_amount: Optional[float] = None
    ledger_scope: Optional[str] = None
    transaction_type: Optional[str] = None
    to_party: Optional[str] = None
    from_party: Optional[str] = None
    customer: Optional[str] = None
    invoice_ref: Optional[str] = None
    department: Optional[str] = None
    miles: Optional[float] = None
    location: Optional[str] = None
    inventory_item_id: Optional[int] = None
    inventory_quantity: Optional[int] = None
    unit_cost_at_sale: Optional[float] = None
    nextcloud_file_path: Optional[str] = None
    nextcloud_file_url: Optional[str] = None
    pool_allocations: Optional[str] = None
    split_group_id: Optional[str] = None

class SplitTransactionRequest(BaseModel):
    items: List[TransactionCreate]

class Transaction(TransactionBase):
    id: int

    class Config:
        from_attributes = True
        from_attributes = True

class ProductBase(BaseModel):
    item_type: str = "inventory" # 'inventory' or 'tool'
    sku: Optional[str] = None
    name: str
    description: Optional[str] = None
    category: str = "General"
    cost_price: float = 0.0
    selling_price: float = 0.0
    stock_quantity: int = 0
    reorder_threshold: int = 5
    is_stock_item: bool = False
    tested_status: Optional[str] = "Untested"
    source_location: Optional[str] = None
    listing_channel: Optional[str] = None
    image_url: Optional[str] = None
    nextcloud_folder_path: Optional[str] = None
    is_active: bool = True

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    item_type: Optional[str] = None
    sku: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    cost_price: Optional[float] = None
    selling_price: Optional[float] = None
    stock_quantity: Optional[int] = None
    reorder_threshold: Optional[int] = None
    is_stock_item: Optional[bool] = None
    tested_status: Optional[str] = None
    source_location: Optional[str] = None
    listing_channel: Optional[str] = None
    image_url: Optional[str] = None
    nextcloud_folder_path: Optional[str] = None
    is_active: Optional[bool] = None

class Product(ProductBase):
    id: int
    created_at: Optional[datetime.datetime] = None
    updated_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True
        from_attributes = True

class InventoryAdjustmentRequest(BaseModel):
    delta: int
    reason: str = "manual_adjustment"
    notes: Optional[str] = None

class InventoryMovement(BaseModel):
    id: int
    product_id: int
    transaction_id: Optional[int] = None
    change_delta: int
    reason: str
    notes: Optional[str] = None
    timestamp: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True
        from_attributes = True

class GoalBase(BaseModel):
    category: Union[str, List[str]]
    amount: float
    period: str = "month"
    user: str = "Shared"
    next_amount: Optional[float] = None
    effective_month: Optional[str] = None
    ledger_scope: str = "personal"

class GoalCreate(GoalBase):
    pass

class Goal(GoalBase):
    id: int

    class Config:
        from_attributes = True
        from_attributes = True

class RecurringBase(BaseModel):
    name: str
    amount: float
    category: str
    period: str = "month"
    notes: Optional[str] = None
    day: Optional[str] = None
    method: Optional[str] = ""
    auto_log: bool = True
    auto_log_start: Optional[str] = None
    last_logged_date: Optional[str] = None
    user: str = "User 1"
    ledger_scope: str = "personal"

class RecurringCreate(RecurringBase):
    pass

class Recurring(RecurringBase):
    id: int

    class Config:
        from_attributes = True
        from_attributes = True

class AssetBase(BaseModel):
    name: str
    purchase_date: datetime.date
    purchase_price: float
    estimated_value: float
    description: Optional[str] = None
    updated_at: datetime.date
    user: Optional[str] = "User 1"

class AssetCreate(AssetBase):
    pass

class Asset(AssetBase):
    id: int

    class Config:
        from_attributes = True
        from_attributes = True

class SavingBase(BaseModel):
    date: datetime.date
    amount: float
    notes: Optional[str] = None
    user: str = "User 1"
    account_name: str = "Emergency Fund"

class SavingCreate(SavingBase):
    pass

class Saving(SavingBase):
    id: int

    class Config:
        from_attributes = True
        from_attributes = True

class SavingsAccountBase(BaseModel):
    name: str
    user: str = "User 1"

class SavingsAccountCreate(SavingsAccountBase):
    pass

class SavingsAccount(SavingsAccountBase):
    id: int

    class Config:
        from_attributes = True
        from_attributes = True

class BulkImportRequest(BaseModel):
    mode: str = "append"  # "append" or "overwrite"
    transactions: List[TransactionCreate]

class BackupRestoreRequest(BaseModel):
    settings: Optional[dict] = None
    transactions: Optional[List[TransactionCreate]] = None
    products: Optional[List[ProductCreate]] = None
    goals: Optional[List[GoalCreate]] = None
    recurrings: Optional[List[RecurringCreate]] = None
    assets: Optional[List[AssetCreate]] = None
    savings: Optional[List[SavingCreate]] = None
    savings_accounts: Optional[List[SavingsAccountCreate]] = None

class DispatchSubscribeRequest(BaseModel):
    email: str
    first_name: Optional[str] = None

class McpKeyCreate(BaseModel):
    name: str = "Default AI Key"
    scope: str = "read_write" # 'read_only' or 'read_write'

class NextcloudConfigUpdate(BaseModel):
    url: str
    username: str
    token: Optional[str] = None
    receipts_folder: Optional[str] = "/BudgetStar/Receipts"
    clear_token: bool = False

class NextcloudTestRequest(BaseModel):
    url: Optional[str] = None
    username: Optional[str] = None
    token: Optional[str] = None
    receipts_folder: Optional[str] = None
    create_folder: bool = True
