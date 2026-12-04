import datetime
from fastapi import HTTPException
from sqlalchemy.orm import Session
from typing import Optional
import models

def apply_transaction_inventory(
    db: Session,
    user_id: str,
    transaction_type: Optional[str],
    inventory_item_id: Optional[int],
    inventory_quantity: int,
    transaction_id: Optional[int] = None,
) -> float:
    """
    Applies stock changes when a transaction is created or updated.
    Returns unit_cost_at_sale (float) for COGS calculation on sales.
    """
    tx_type = (transaction_type or "expense").lower().strip()
    qty = int(inventory_quantity or 0)
    if not inventory_item_id or qty <= 0 or tx_type not in ("sale", "restock"):
        return 0.0

    product = (
        db.query(models.Product)
        .filter(models.Product.id == inventory_item_id, models.Product.user_id == user_id)
        .first()
    )
    if not product:
        raise HTTPException(
            status_code=404,
            detail=f"Linked inventory product (ID {inventory_item_id}) not found."
        )

    if tx_type == "sale":
        if (getattr(product, "item_type", None) or "inventory").lower().strip() == "tool":
            raise HTTPException(
                status_code=400,
                detail=f"'{product.name}' is tracked as a Tool/Equipment item and cannot be linked to a sale."
            )
        if product.stock_quantity < qty:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for '{product.name}'. In stock: {product.stock_quantity}, requested: {qty}."
            )
        product.stock_quantity -= qty
        product.updated_at = datetime.datetime.utcnow()
        movement = models.InventoryMovement(
            user_id=user_id,
            product_id=product.id,
            transaction_id=transaction_id,
            change_delta=-qty,
            reason="sale",
            notes=f"Sold {qty} unit(s) via transaction" + (f" #{transaction_id}" if transaction_id else ""),
            timestamp=datetime.datetime.utcnow(),
        )
        db.add(movement)
        return float(product.cost_price or 0.0)

    elif tx_type == "restock":
        product.stock_quantity += qty
        product.updated_at = datetime.datetime.utcnow()
        movement = models.InventoryMovement(
            user_id=user_id,
            product_id=product.id,
            transaction_id=transaction_id,
            change_delta=qty,
            reason="restock",
            notes=f"Restocked {qty} unit(s) via transaction" + (f" #{transaction_id}" if transaction_id else ""),
            timestamp=datetime.datetime.utcnow(),
        )
        db.add(movement)
        return float(product.cost_price or 0.0)

    return 0.0


def reverse_transaction_inventory(
    db: Session,
    user_id: str,
    db_transaction: models.Transaction,
):
    """
    Reverses prior stock changes when a transaction is updated or deleted.
    """
    tx_type = (db_transaction.transaction_type or "expense").lower().strip()
    item_id = db_transaction.inventory_item_id
    qty = int(db_transaction.inventory_quantity or 0)

    if not item_id or qty <= 0 or tx_type not in ("sale", "restock"):
        return

    product = (
        db.query(models.Product)
        .filter(models.Product.id == item_id, models.Product.user_id == user_id)
        .first()
    )
    if not product:
        return

    if tx_type == "sale":
        # Sale had decremented stock; reversal increments stock back
        delta = qty
        product.stock_quantity += delta
    else:
        # Restock had incremented stock; reversal decrements stock
        delta = -qty
        if product.stock_quantity + delta < 0:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot reverse restock for '{product.name}': stock would drop below 0 (current: {product.stock_quantity}, reversal: {delta})."
            )
        product.stock_quantity += delta

    product.updated_at = datetime.datetime.utcnow()
    movement = models.InventoryMovement(
        user_id=user_id,
        product_id=product.id,
        transaction_id=db_transaction.id,
        change_delta=delta,
        reason="reversal",
        notes=f"Reversed {tx_type} of {qty} unit(s) from transaction #{db_transaction.id}",
        timestamp=datetime.datetime.utcnow(),
    )
    db.add(movement)


def adjust_product_stock(
    db: Session,
    user_id: str,
    product_id: int,
    delta: int,
    reason: str = "manual_adjustment",
    notes: Optional[str] = None,
) -> models.Product:
    """
    Manually adjusts product stock with floor validation and audit movement logging.
    """
    product = (
        db.query(models.Product)
        .filter(models.Product.id == product_id, models.Product.user_id == user_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if product.stock_quantity + delta < 0:
        raise HTTPException(
            status_code=400,
            detail=f"Stock quantity cannot be negative (current: {product.stock_quantity}, adjustment: {delta})."
        )

    product.stock_quantity += delta
    product.updated_at = datetime.datetime.utcnow()

    movement = models.InventoryMovement(
        user_id=user_id,
        product_id=product.id,
        transaction_id=None,
        change_delta=delta,
        reason=reason or "manual_adjustment",
        notes=notes or f"Manual stock adjustment ({'+' if delta >= 0 else ''}{delta})",
        timestamp=datetime.datetime.utcnow(),
    )
    db.add(movement)
    return product
