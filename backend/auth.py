import os
import jwt
from jwt import PyJWKClient
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional

# Configuration: Pass your Clerk Frontend API or JWKS URL and PEM via environment
CLERK_JWKS_URL = os.getenv("CLERK_JWKS_URL")  # e.g., "https://<clerk-domain>/.well-known/jwks.json"
CLERK_PEM_PUBLIC_KEY = os.getenv("CLERK_PEM_PUBLIC_KEY")  # Optional raw RSA PEM public key

# Storage Quota Configuration: 1 GB per user (1,073,741,824 bytes)
MAX_USER_STORAGE_BYTES = int(os.getenv("MAX_USER_STORAGE_BYTES", 1024 * 1024 * 1024))

security = HTTPBearer(auto_error=False)

jwks_client = None
if CLERK_JWKS_URL:
    try:
        jwks_client = PyJWKClient(CLERK_JWKS_URL)
    except Exception as e:
        print(f"Warning: Failed to initialize Clerk JWKS client: {e}")

def get_current_user_id(credentials: Optional[HTTPAuthorizationCredentials] = Security(security)) -> Optional[str]:
    """
    Validates Clerk JWT authentication for BudgetStar sync endpoints.
    
    Behavior:
    - If no Bearer token is provided: Returns None (allows anonymous local/offline requests).
    - If a valid Clerk Bearer token is provided: Returns the user's Clerk ID (sub).
    - If a token is provided but expired/invalid: Raises HTTP 401 Unauthorized.
    """
    if not credentials:
        return None

    token = credentials.credentials
    if not token:
        return None

    # Fail closed: reject unverified tokens if keys/JWKS are not configured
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
            total += len(t.description or "") + len(t.notes or "") + len(t.category or "") + 128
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
    """Rejects request if user's data + incoming payload exceeds the 1 GB storage quota."""
    if not user_id or user_id == "default":
        return
    current_used = get_user_storage_footprint(db, user_id)
    if current_used + incoming_bytes > MAX_USER_STORAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Storage quota exceeded. Free Serpilas accounts include 1 GB of cloud sync storage. Current: {current_used / (1024*1024):.2f} MB."
        )
