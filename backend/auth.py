import os
import secrets
import hashlib
import sqlite3
import datetime
import jwt
from jwt import PyJWKClient
from fastapi import HTTPException, Security, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, List, Dict, Any

# Configuration: Pass your Clerk Frontend API or JWKS URL and PEM via environment
CLERK_JWKS_URL = os.getenv("CLERK_JWKS_URL")  # e.g., "https://<clerk-domain>/.well-known/jwks.json"
CLERK_PEM_PUBLIC_KEY = os.getenv("CLERK_PEM_PUBLIC_KEY")  # Optional raw RSA PEM public key
AUTH_USERS_DB = os.getenv("SERPILAS_USERS_DB", "/app/auth_data/users.db")

# Storage Quota Configuration: 1 GB per user (1,073,741,824 bytes)
MAX_USER_STORAGE_BYTES = int(os.getenv("MAX_USER_STORAGE_BYTES", 1024 * 1024 * 1024))

# Beta Access Allowlist (comma-separated emails)
BETA_ALLOWED_EMAILS = {
    e.strip().lower()
    for e in os.getenv("BETA_ALLOWED_EMAILS", "elric.projects@gmail.com,elricclark1@gmail.com").split(",")
    if e.strip()
}


def is_user_beta_eligible(user_id: Optional[str] = None, email: Optional[str] = None, db_path: str = AUTH_USERS_DB) -> bool:
    """Checks whether a given Clerk user_id or email is in the Serpilas Beta allowlist or has opted into the Beta channel in Serpilas Account Settings."""
    clean_email = email.strip().lower() if email else None
    if clean_email and clean_email in BETA_ALLOWED_EMAILS:
        return True
    if not user_id and not clean_email:
        return False
    try:
        if os.path.exists(db_path):
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute("PRAGMA table_info(users)")
            cols = [r[1] for r in cursor.fetchall()]
            has_beta_col = "beta_opt_in" in cols

            if user_id and user_id != "default":
                query = "SELECT email" + (", beta_opt_in" if has_beta_col else "") + " FROM users WHERE clerk_id = ?"
                cursor.execute(query, (user_id,))
                row = cursor.fetchone()
                if row:
                    if row[0] and str(row[0]).strip().lower() in BETA_ALLOWED_EMAILS:
                        conn.close()
                        return True
                    if has_beta_col and len(row) > 1 and bool(row[1]):
                        conn.close()
                        return True

            if clean_email and has_beta_col:
                cursor.execute("SELECT beta_opt_in FROM users WHERE lower(email) = ?", (clean_email,))
                erow = cursor.fetchone()
                if erow and bool(erow[0]):
                    conn.close()
                    return True

            conn.close()
    except Exception as e:
        print(f"Beta eligibility check error: {e}")
    return False

security = HTTPBearer(auto_error=False)

jwks_client = None
if CLERK_JWKS_URL:
    try:
        jwks_client = PyJWKClient(CLERK_JWKS_URL)
    except Exception as e:
        print(f"Warning: Failed to initialize Clerk JWKS client: {e}")


def init_api_keys_table(db_path: str = AUTH_USERS_DB):
    """Ensures the api_keys table exists in the shared Serpilas auth SQLite database."""
    try:
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS api_keys (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                clerk_id TEXT NOT NULL,
                name TEXT NOT NULL,
                key_prefix TEXT NOT NULL,
                key_hash TEXT UNIQUE NOT NULL,
                scope TEXT NOT NULL DEFAULT 'read_write',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_used_at TIMESTAMP
            );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_api_keys_clerk_id ON api_keys(clerk_id);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);")
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"Warning: Could not initialize api_keys table at {db_path}: {e}")


def hash_api_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def verify_api_key(raw_key: str, db_path: str = AUTH_USERS_DB) -> Optional[Dict[str, Any]]:
    """Validates a sp_live_... API key against the shared Serpilas auth database."""
    if not raw_key or not raw_key.startswith("sp_live_"):
        return None
    init_api_keys_table(db_path)
    key_hash = hash_api_key(raw_key)
    try:
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, clerk_id, name, scope, key_prefix, created_at FROM api_keys WHERE key_hash = ?",
            (key_hash,),
        )
        row = cursor.fetchone()
        if not row:
            conn.close()
            return None
        now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        cursor.execute("UPDATE api_keys SET last_used_at = ? WHERE id = ?", (now_str, row["id"]))
        conn.commit()
        result = dict(row)
        conn.close()
        return result
    except Exception as e:
        print(f"Error verifying API key: {e}")
        return None


def create_api_key(clerk_id: str, name: str = "Default AI Key", scope: str = "read_write", db_path: str = AUTH_USERS_DB) -> Dict[str, Any]:
    """Generates a new sp_live_... API key for a user and stores its SHA-256 hash."""
    init_api_keys_table(db_path)
    raw_secret = secrets.token_urlsafe(24)
    raw_key = f"sp_live_{raw_secret}"
    key_prefix = raw_key[:14] + "..."
    key_hash = hash_api_key(raw_key)
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    clean_scope = "read_only" if scope == "read_only" else "read_write"

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO api_keys (clerk_id, name, key_prefix, key_hash, scope, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (clerk_id, name.strip() or "AI Assistant Key", key_prefix, key_hash, clean_scope, now_str),
    )
    key_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return {
        "id": key_id,
        "clerk_id": clerk_id,
        "name": name.strip() or "AI Assistant Key",
        "key": raw_key,
        "key_prefix": key_prefix,
        "scope": clean_scope,
        "created_at": now_str,
    }


def list_api_keys(clerk_id: str, db_path: str = AUTH_USERS_DB) -> List[Dict[str, Any]]:
    init_api_keys_table(db_path)
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute(
        "SELECT id, clerk_id, name, key_prefix, scope, created_at, last_used_at FROM api_keys WHERE clerk_id = ? ORDER BY id DESC",
        (clerk_id,),
    )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows


def revoke_api_key(clerk_id: str, key_id: int, db_path: str = AUTH_USERS_DB) -> bool:
    init_api_keys_table(db_path)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM api_keys WHERE id = ? AND clerk_id = ?", (key_id, clerk_id))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def get_current_user_id(
    request: Request = None,
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
) -> Optional[str]:
    """
    Validates Clerk JWT authentication OR Serpilas MCP API keys (sp_live_...) for BudgetStar endpoints.
    
    Behavior:
    - If no Bearer token is provided: Returns None (allows anonymous local/offline requests).
    - If a valid sp_live_... API key is provided: Returns the key owner's clerk_id.
    - If a valid Clerk Bearer token is provided: Returns the user's Clerk ID (sub).
    - If a token is provided but expired/invalid: Raises HTTP 401 Unauthorized.
    """
    if not credentials:
        return None

    token = credentials.credentials
    if not token:
        return None

    # 1. Check if token is a Serpilas MCP / Personal API Key
    if token.startswith("sp_live_"):
        key_record = verify_api_key(token)
        if not key_record:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or revoked Serpilas API key."
            )
        if (
            key_record.get("scope") == "read_only"
            and request is not None
            and request.method in ("POST", "PUT", "PATCH", "DELETE")
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="API key has read_only scope and cannot modify data."
            )
        return key_record["clerk_id"]

    # 2. Otherwise validate as Clerk JWT
    if not CLERK_JWKS_URL and not CLERK_PEM_PUBLIC_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication server configuration error: Clerk keys not configured."
        )

    try:
        if CLERK_JWKS_URL and jwks_client:
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],
                options={"verify_aud": False}
            )
        elif CLERK_PEM_PUBLIC_KEY:
            payload = jwt.decode(
                token,
                CLERK_PEM_PUBLIC_KEY,
                algorithms=["RS256"],
                options={"verify_aud": False}
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Clerk authentication is not properly configured on server."
            )

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing subject (sub) claim."
            )
        return user_id

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired. Please log in again."
        )
    except jwt.PyJWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Could not validate credentials: {str(e)}"
        )


def get_user_storage_footprint(db, user_id: str) -> int:
    """Calculates approximate storage footprint (in bytes) across all tables for user_id."""
    if not user_id:
        return 0
    import models
    total = 0
    try:
        txs = db.query(models.Transaction).filter(models.Transaction.user_id == user_id).all()
        for t in txs:
            total += len(t.description or "") + len(t.notes or "") + len(t.category or "") + len(t.to_party or "") + len(t.customer or "") + 160
        products = db.query(models.Product).filter(models.Product.user_id == user_id).all()
        for p in products:
            total += len(p.name or "") + len(p.description or "") + len(p.sku or "") + 128
        movements = db.query(models.InventoryMovement).filter(models.InventoryMovement.user_id == user_id).count()
        total += movements * 64
        goals = db.query(models.Goal).filter(models.Goal.user_id == user_id).all()
        for g in goals:
            total += len(g.category or "") + 64
        recs = db.query(models.Recurring).filter(models.Recurring.user_id == user_id).all()
        for r in recs:
            total += len(r.name or "") + len(r.notes or "") + 64
        assets = db.query(models.Asset).filter(models.Asset.user_id == user_id).all()
        for a in assets:
            total += len(a.name or "") + len(a.description or "") + 64
        savs = db.query(models.Saving).filter(models.Saving.user_id == user_id).all()
        for s in savs:
            total += len(s.notes or "") + len(s.account_name or "") + 64
        u_settings = db.query(models.UserSettings).filter(models.UserSettings.user_id == user_id).first()
        if u_settings and u_settings.settings_json:
            total += len(u_settings.settings_json.encode('utf-8')) + 64
    except Exception as e:
        print(f"Error calculating storage footprint: {e}")
    return total


def verify_storage_quota(db, user_id: str, incoming_bytes: int = 0):
    """Rejects request if user's data + incoming payload exceeds the shared 1 GB storage quota."""
    if not user_id or user_id == "default":
        return
    current_used = get_user_storage_footprint(db, user_id)
    if current_used + incoming_bytes > MAX_USER_STORAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Storage quota exceeded. Free Serpilas accounts include 1 GB of cloud sync storage. Current: {current_used / (1024*1024):.2f} MB."
        )

    internal_secret = os.getenv("SERPILAS_INTERNAL_SECRET", "").strip()
    api_url = os.getenv("SERPILAS_API_URL", "").strip().rstrip("/")
    if internal_secret and api_url and str(user_id).startswith("user_"):
        try:
            import json
            import urllib.request
            req = urllib.request.Request(
                f"{api_url}/api/internal/quota/{user_id}?incoming_bytes={max(0, int(incoming_bytes or 0))}",
                headers={"X-Serpilas-Internal-Secret": internal_secret},
                method="GET",
            )
            with urllib.request.urlopen(req, timeout=1.5) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8"))
                    quota = data.get("quota") or {}
                    if quota.get("allowed") is False:
                        raise HTTPException(
                            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            detail=f"Shared 1 GB Serpilas storage quota exceeded ({quota.get('formatted_used', '1.00 GB')} / {quota.get('formatted_total', '1.00 GB')})."
                        )
        except HTTPException:
            raise
        except Exception:
            pass
