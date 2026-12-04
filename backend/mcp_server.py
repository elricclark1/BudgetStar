import asyncio
import datetime
import json
import uuid
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy.orm import Session

import auth
import models
from database import SessionLocal

router = APIRouter()

# Active SSE sessions: session_id -> {"queue": asyncio.Queue, "user_id": str, "scope": str}
SSE_SESSIONS: Dict[str, Dict[str, Any]] = {}


def resolve_mcp_auth(request: Request, api_key: Optional[str] = None) -> Dict[str, str]:
    """Resolves Bearer token or query api_key to {'user_id': ..., 'scope': ...}."""
    token = None
    auth_header = request.headers.get("Authorization") or request.headers.get("authorization")
    if auth_header and auth_header.lower().startswith("bearer "):
        token = auth_header.split(" ", 1)[1].strip()
    elif api_key:
        token = api_key.strip()

    if not token:
        raise HTTPException(status_code=401, detail="Missing Authorization Bearer token (sp_live_...).")

    if token.startswith("sp_live_"):
        key_record = auth.verify_api_key(token)
        if not key_record:
            raise HTTPException(status_code=401, detail="Invalid or revoked Serpilas API key.")
        return {
            "user_id": key_record["clerk_id"],
            "scope": key_record.get("scope", "read_write"),
            "key_name": key_record.get("name", "MCP Key"),
        }

    # Fallback: validate Clerk JWT if provided
    from fastapi.security import HTTPAuthorizationCredentials
    uid = auth.get_current_user_id(
        request=request,
        credentials=HTTPAuthorizationCredentials(scheme="Bearer", credentials=token),
    )
    if not uid:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials.")
    return {"user_id": uid, "scope": "read_write", "key_name": "Clerk Session"}


MCP_TOOLS = [
    {
        "name": "budgetstar_get_summary",
        "description": "Get a financial summary for Personal or Business mode, including total income/revenue, expenses, net cashflow, fixed vs. variable spending, budget goals, and inventory valuation.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "ledger_scope": {
                    "type": "string",
                    "enum": ["personal", "business"],
                    "description": "Which ledger to summarize ('personal' or 'business'). Defaults to 'personal'.",
                },
                "month": {
                    "type": "string",
                    "description": "Optional YYYY-MM filter (e.g. '2026-11'). Omit for all-time + current-month breakdown.",
                },
            },
        },
    },
    {
        "name": "budgetstar_list_transactions",
        "description": "List transactions from BudgetStar with optional filters for ledger scope, category, search query, date range, and limit.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "ledger_scope": {
                    "type": "string",
                    "enum": ["personal", "business"],
                    "description": "Ledger scope ('personal' or 'business'). Defaults to 'personal'.",
                },
                "category": {"type": "string", "description": "Optional exact category filter."},
                "search": {"type": "string", "description": "Optional substring match on description, notes, or vendor."},
                "start_date": {"type": "string", "description": "Optional start date YYYY-MM-DD (inclusive)."},
                "end_date": {"type": "string", "description": "Optional end date YYYY-MM-DD (inclusive)."},
                "limit": {"type": "integer", "description": "Max transactions to return (default 50, max 250)."},
            },
        },
    },
    {
        "name": "budgetstar_log_transaction",
        "description": "Log a new expense, sale, restock, or income transaction in BudgetStar. Requires read_write key scope.",
        "inputSchema": {
            "type": "object",
            "required": ["description", "amount"],
            "properties": {
                "ledger_scope": {
                    "type": "string",
                    "enum": ["personal", "business"],
                    "description": "'personal' (default) or 'business'.",
                },
                "date": {"type": "string", "description": "Transaction date YYYY-MM-DD (defaults to today)."},
                "description": {"type": "string", "description": "What the purchase, sale, or bill was for."},
                "amount": {"type": "number", "description": "Positive dollar amount."},
                "category": {"type": "string", "description": "Category name (e.g. 'Groceries', 'Fuel', 'Sales Revenue')."},
                "method": {"type": "string", "description": "Payment method (e.g. 'Credit Card', 'Cash', 'Business Checking')."},
                "necessity": {"type": "integer", "description": "1 to 5 star necessity rating (default 3)."},
                "user": {"type": "string", "description": "Member or profile name (default 'User 1')."},
                "transaction_type": {
                    "type": "string",
                    "enum": ["expense", "sale", "restock", "pay_employee", "transfer"],
                    "description": "Transaction type (default 'expense').",
                },
                "notes": {"type": "string", "description": "Optional notes."},
                "to_party": {"type": "string", "description": "Optional vendor/recipient."},
                "customer": {"type": "string", "description": "Optional customer name (for sales)."},
                "miles": {"type": "number", "description": "Optional business mileage driven."},
            },
        },
    },
    {
        "name": "budgetstar_get_inventory",
        "description": "List products and workshop tools/equipment from BudgetStar Business & Inventory catalog.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "search": {"type": "string", "description": "Optional search query for product/tool name or SKU."},
                "category": {"type": "string", "description": "Optional category filter."},
                "item_type": {
                    "type": "string",
                    "enum": ["all", "inventory", "tool"],
                    "description": "Filter by item type: 'inventory' (for sale), 'tool' (workshop tools/equipment), or 'all' (default).",
                },
                "low_stock_only": {"type": "boolean", "description": "If true, only return for-sale inventory items at or below reorder_threshold."},
            },
        },
    },
    {
        "name": "budgetstar_update_stock",
        "description": "Adjust stock quantity for a product in BudgetStar and record an InventoryMovement audit entry. Requires read_write key scope.",
        "inputSchema": {
            "type": "object",
            "required": ["product_id", "change_delta"],
            "properties": {
                "product_id": {"type": "integer", "description": "ID of the product to adjust."},
                "change_delta": {"type": "integer", "description": "Signed integer change in stock (e.g. +5 for restock, -1 for sale/use)."},
                "reason": {"type": "string", "description": "Reason ('restock', 'sale', 'manual_adjustment'). Defaults to 'manual_adjustment'."},
                "notes": {"type": "string", "description": "Optional audit note."},
            },
        },
    },
    {
        "name": "serpilas_account_status",
        "description": "Get Serpilas Cloud Account storage quota usage, active workspace mode, and record counts.",
        "inputSchema": {
            "type": "object",
            "properties": {},
        },
    },
]

WRITE_TOOLS = {"budgetstar_log_transaction", "budgetstar_update_stock"}


def execute_mcp_tool(tool_name: str, args: Dict[str, Any], auth_ctx: Dict[str, str], db: Session) -> Dict[str, Any]:
    uid = auth_ctx["user_id"]
    scope = auth_ctx.get("scope", "read_write")

    if tool_name in WRITE_TOOLS and scope == "read_only":
        raise ValueError(f"Permission denied: API key has 'read_only' scope and cannot run '{tool_name}'.")

    if tool_name == "budgetstar_get_summary":
        ledger_scope = (args.get("ledger_scope") or "personal").lower()
        if ledger_scope not in ("personal", "business"):
            ledger_scope = "personal"
        month_filter = (args.get("month") or "").strip()

        txs = (
            db.query(models.Transaction)
            .filter(models.Transaction.user_id == uid, models.Transaction.ledger_scope == ledger_scope)
            .all()
        )
        if month_filter:
            txs = [t for t in txs if str(t.date).startswith(month_filter)]

        total_income = 0.0
        total_expenses = 0.0
        fixed_expenses = 0.0
        variable_expenses = 0.0
        total_miles = 0.0
        by_category: Dict[str, float] = {}

        for t in txs:
            amt = float(t.amount or 0.0)
            total_miles += float(t.miles or 0.0)
            cat_lower = (t.category or "").strip().lower()
            is_income = (t.transaction_type == "sale") or (cat_lower == "income")
            if is_income:
                total_income += amt
            else:
                net_amt = max(0.0, amt - float(t.reimbursement_amount or 0.0)) if t.is_reimbursed else amt
                total_expenses += net_amt
                by_category[t.category or "Uncategorized"] = round(
                    by_category.get(t.category or "Uncategorized", 0.0) + net_amt, 2
                )
                if "living" in cat_lower or "utility" in cat_lower or cat_lower == "rent":
                    fixed_expenses += net_amt
                else:
                    variable_expenses += net_amt

        goals = (
            db.query(models.Goal)
            .filter(models.Goal.user_id == uid, models.Goal.ledger_scope == ledger_scope)
            .all()
        )
        products = db.query(models.Product).filter(models.Product.user_id == uid, models.Product.is_active == True).all()
        for_sale_products = [p for p in products if (p.item_type or "inventory") != "tool"]
        tool_items = [p for p in products if (p.item_type or "inventory") == "tool"]
        inventory_cost_value = sum(float(p.cost_price or 0) * int(p.stock_quantity or 0) for p in for_sale_products)
        inventory_retail_value = sum(float(p.selling_price or 0) * int(p.stock_quantity or 0) for p in for_sale_products)
        tools_cost_value = sum(float(p.cost_price or 0) * int(p.stock_quantity or 0) for p in tool_items)
        tools_total_units = sum(int(p.stock_quantity or 0) for p in tool_items)

        return {
            "ledger_scope": ledger_scope,
            "month_filter": month_filter or "all",
            "transaction_count": len(txs),
            "total_income_or_revenue": round(total_income, 2),
            "total_expenses": round(total_expenses, 2),
            "net_cashflow": round(total_income - total_expenses, 2),
            "fixed_expenses": round(fixed_expenses, 2),
            "variable_expenses": round(variable_expenses, 2),
            "total_miles": round(total_miles, 1),
            "expenses_by_category": by_category,
            "goals": [
                {"id": g.id, "category": g.category, "amount": g.amount, "period": g.period, "user": g.user}
                for g in goals
            ],
            "inventory_summary": {
                "active_skus": len(for_sale_products),
                "total_cost_value": round(inventory_cost_value, 2),
                "total_retail_value": round(inventory_retail_value, 2),
            },
            "tools_summary": {
                "active_tools": len(tool_items),
                "total_units": tools_total_units,
                "total_cost_value": round(tools_cost_value, 2),
            },
        }

    elif tool_name == "budgetstar_list_transactions":
        ledger_scope = (args.get("ledger_scope") or "personal").lower()
        limit = min(max(int(args.get("limit") or 50), 1), 250)
        q = db.query(models.Transaction).filter(
            models.Transaction.user_id == uid,
            models.Transaction.ledger_scope == ledger_scope,
        )
        if args.get("category"):
            q = q.filter(models.Transaction.category == args["category"])
        if args.get("start_date"):
            q = q.filter(models.Transaction.date >= datetime.date.fromisoformat(args["start_date"]))
        if args.get("end_date"):
            q = q.filter(models.Transaction.date <= datetime.date.fromisoformat(args["end_date"]))
        if args.get("search"):
            s = f"%{args['search'].strip()}%"
            q = q.filter(
                (models.Transaction.description.ilike(s))
                | (models.Transaction.notes.ilike(s))
                | (models.Transaction.to_party.ilike(s))
            )
        rows = q.order_by(models.Transaction.date.desc(), models.Transaction.id.desc()).limit(limit).all()
        return {
            "count": len(rows),
            "transactions": [
                {
                    "id": r.id,
                    "date": str(r.date),
                    "description": r.description,
                    "amount": r.amount,
                    "category": r.category,
                    "method": r.method,
                    "necessity": r.necessity,
                    "user": r.user,
                    "transaction_type": r.transaction_type,
                    "ledger_scope": r.ledger_scope,
                    "to_party": r.to_party,
                    "customer": r.customer,
                    "miles": r.miles,
                    "notes": r.notes,
                }
                for r in rows
            ],
        }

    elif tool_name == "budgetstar_log_transaction":
        auth.verify_storage_quota(db, uid, incoming_bytes=512)
        ledger_scope = (args.get("ledger_scope") or "personal").lower()
        if ledger_scope not in ("personal", "business"):
            ledger_scope = "personal"
        date_str = args.get("date") or datetime.date.today().isoformat()
        tx_date = datetime.date.fromisoformat(date_str)
        amount = float(args["amount"])
        if amount < 0:
            raise ValueError("amount must be non-negative.")
        necessity = min(max(int(args.get("necessity") or 3), 1), 5)

        tx = models.Transaction(
            user_id=uid,
            ledger_scope=ledger_scope,
            date=tx_date,
            description=str(args["description"]).strip(),
            amount=amount,
            necessity=necessity,
            method=str(args.get("method") or ("Business Checking" if ledger_scope == "business" else "Credit Card")),
            category=str(args.get("category") or ("Sales Revenue" if args.get("transaction_type") == "sale" else "Miscellaneous")),
            user=str(args.get("user") or "User 1"),
            transaction_type=str(args.get("transaction_type") or "expense"),
            notes=args.get("notes"),
            to_party=args.get("to_party"),
            customer=args.get("customer"),
            miles=float(args.get("miles") or 0.0),
        )
        db.add(tx)
        db.commit()
        db.refresh(tx)
        return {
            "ok": True,
            "transaction": {
                "id": tx.id,
                "date": str(tx.date),
                "description": tx.description,
                "amount": tx.amount,
                "category": tx.category,
                "ledger_scope": tx.ledger_scope,
                "transaction_type": tx.transaction_type,
            },
        }

    elif tool_name == "budgetstar_get_inventory":
        q = db.query(models.Product).filter(models.Product.user_id == uid, models.Product.is_active == True)
        item_type_arg = (args.get("item_type") or "all").lower().strip()
        if item_type_arg in ("inventory", "tool"):
            q = q.filter(models.Product.item_type == item_type_arg)
        if args.get("category"):
            q = q.filter(models.Product.category == args["category"])
        if args.get("search"):
            s = f"%{args['search'].strip()}%"
            q = q.filter((models.Product.name.ilike(s)) | (models.Product.sku.ilike(s)))
        items = q.order_by(models.Product.name.asc()).all()
        if args.get("low_stock_only"):
            items = [
                p for p in items
                if (p.item_type or "inventory") != "tool"
                and bool(p.is_stock_item)
                and p.stock_quantity <= p.reorder_threshold
            ]
        return {
            "count": len(items),
            "products": [
                {
                    "id": p.id,
                    "item_type": p.item_type or "inventory",
                    "is_stock_item": bool(p.is_stock_item),
                    "sku": p.sku,
                    "name": p.name,
                    "category": p.category,
                    "cost_price": p.cost_price,
                    "selling_price": p.selling_price,
                    "stock_quantity": p.stock_quantity,
                    "reorder_threshold": p.reorder_threshold,
                    "tested_status": p.tested_status,
                    "source_location": p.source_location,
                    "listing_channel": p.listing_channel,
                }
                for p in items
            ],
        }

    elif tool_name == "budgetstar_update_stock":
        auth.verify_storage_quota(db, uid, incoming_bytes=256)
        product_id = int(args["product_id"])
        change_delta = int(args["change_delta"])
        product = (
            db.query(models.Product)
            .filter(models.Product.id == product_id, models.Product.user_id == uid)
            .first()
        )
        if not product:
            raise ValueError(f"Product ID {product_id} not found.")
        new_qty = product.stock_quantity + change_delta
        if new_qty < 0:
            raise ValueError(f"Insufficient stock: current quantity is {product.stock_quantity}, cannot apply {change_delta}.")
        product.stock_quantity = new_qty
        movement = models.InventoryMovement(
            user_id=uid,
            product_id=product.id,
            change_delta=change_delta,
            reason=str(args.get("reason") or "manual_adjustment"),
            notes=args.get("notes") or "Updated via MCP",
        )
        db.add(movement)
        db.commit()
        db.refresh(product)
        return {
            "ok": True,
            "product_id": product.id,
            "name": product.name,
            "new_stock_quantity": product.stock_quantity,
            "change_delta": change_delta,
        }

    elif tool_name == "serpilas_account_status":
        used_bytes = auth.get_user_storage_footprint(db, uid)
        limit_bytes = auth.MAX_USER_STORAGE_BYTES
        tx_count = db.query(models.Transaction).filter(models.Transaction.user_id == uid).count()
        prod_count = db.query(models.Product).filter(models.Product.user_id == uid).count()
        u_set = db.query(models.UserSettings).filter(models.UserSettings.user_id == uid).first()
        return {
            "user_id": uid,
            "key_scope": scope,
            "app_mode": u_set.app_mode if u_set else "personal",
            "storage": {
                "used_bytes": used_bytes,
                "used_mb": round(used_bytes / (1024 * 1024), 3),
                "limit_gb": 1,
                "percent_used": round((used_bytes / limit_bytes) * 100, 4),
            },
            "counts": {
                "transactions": tx_count,
                "products": prod_count,
            },
        }

    raise ValueError(f"Unknown tool: {tool_name}")


def handle_jsonrpc_message(payload: Dict[str, Any], auth_ctx: Dict[str, str]) -> Optional[Dict[str, Any]]:
    """Processes a single MCP JSON-RPC 2.0 message and returns a JSON-RPC response dict (or None for notifications)."""
    method = payload.get("method", "")
    msg_id = payload.get("id")
    params = payload.get("params") or {}

    # Notifications have no id and expect no response body
    if msg_id is None:
        return None

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "protocolVersion": params.get("protocolVersion") or "2024-11-05",
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "budgetstar-mcp", "version": "2.3.0"},
            },
        }

    if method == "ping":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {}}

    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {"tools": MCP_TOOLS}}

    if method == "tools/call":
        tool_name = params.get("name")
        tool_args = params.get("arguments") or {}
        db = SessionLocal()
        try:
            result_data = execute_mcp_tool(tool_name, tool_args, auth_ctx, db)
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps(result_data, indent=2)}],
                    "isError": False,
                },
            }
        except Exception as err:
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": {
                    "content": [{"type": "text", "text": f"Error: {str(err)}"}],
                    "isError": True,
                },
            }
        finally:
            db.close()

    return {
        "jsonrpc": "2.0",
        "id": msg_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


@router.get("/mcp/sse")
async def mcp_sse_stream(request: Request, api_key: Optional[str] = Query(default=None)):
    """Classic MCP SSE transport: streams endpoint event followed by JSON-RPC responses."""
    auth_ctx = resolve_mcp_auth(request, api_key=api_key)
    session_id = uuid.uuid4().hex
    queue: asyncio.Queue = asyncio.Queue()
    SSE_SESSIONS[session_id] = {"queue": queue, "auth_ctx": auth_ctx}

    # Build message POST endpoint path preserving prefix (/api/mcp/messages when proxied via /api)
    forwarded_prefix = "/api" if "budgetstar.serpilas.com" in (request.headers.get("host") or "") else "/api"
    post_endpoint = f"{forwarded_prefix}/mcp/messages?session_id={session_id}"

    async def event_generator():
        try:
            yield f"event: endpoint\ndata: {post_endpoint}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    msg = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"event: message\ndata: {json.dumps(msg)}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            SSE_SESSIONS.pop(session_id, None)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/mcp/messages")
async def mcp_sse_messages(
    request: Request,
    session_id: str = Query(...),
    api_key: Optional[str] = Query(default=None),
):
    """Receives JSON-RPC messages for an active SSE session and pushes responses onto the SSE stream."""
    session = SSE_SESSIONS.get(session_id)
    if session:
        auth_ctx = session["auth_ctx"]
    else:
        auth_ctx = resolve_mcp_auth(request, api_key=api_key)

    payload = await request.json()
    response = handle_jsonrpc_message(payload, auth_ctx)
    if response is not None and session:
        await session["queue"].put(response)
    return JSONResponse(content=response or {"ok": True}, status_code=202 if session else 200)


@router.post("/mcp/sse")
@router.post("/mcp")
async def mcp_streamable_http(request: Request, api_key: Optional[str] = Query(default=None)):
    """Streamable HTTP JSON-RPC transport on /api/mcp/sse and /api/mcp for modern MCP clients."""
    auth_ctx = resolve_mcp_auth(request, api_key=api_key)
    payload = await request.json()
    if isinstance(payload, list):
        responses = [r for m in payload if (r := handle_jsonrpc_message(m, auth_ctx)) is not None]
        return JSONResponse(content=responses)
    response = handle_jsonrpc_message(payload, auth_ctx)
    if response is None:
        return JSONResponse(content={}, status_code=202)
    return JSONResponse(content=response)
