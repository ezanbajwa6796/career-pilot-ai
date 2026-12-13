from typing import Optional
from fastapi import Header, HTTPException
from supabase import Client, create_client
from app.config import settings

_supabase_client: Optional[Client] = None


def get_supabase() -> Optional[Client]:
    global _supabase_client
    if _supabase_client is None and settings.SUPABASE_URL and settings.SUPABASE_SECRET_KEY:
        _supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SECRET_KEY)
    return _supabase_client


async def get_optional_user(authorization: Optional[str] = Header(default=None)):
    """Verify Supabase JWT if Authorization Bearer header is provided; returns user dict or None."""
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None
    sb = get_supabase()
    if not sb:
        return None
    try:
        resp = sb.auth.get_user(token)
        return resp.user if resp else None
    except Exception:
        return None


async def require_user(authorization: Optional[str] = Header(default=None)):
    """Require a valid Supabase Bearer JWT."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    user = await get_optional_user(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token")
    return user
