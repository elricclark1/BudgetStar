from sqlalchemy import Column, Integer, String, Float, Date, CheckConstraint, Boolean, UniqueConstraint, DateTime, Text
import datetime
from database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True, nullable=True, default="default")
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
    name = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False)
    period = Column(String, nullable=False, default="month") # 'month', 'year', 'week'
    notes = Column(String, nullable=True)
    day = Column(String, nullable=True)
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
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

