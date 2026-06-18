"""JWT auth utilities for email/password.

Supports BOTH:
  - httpOnly cookie auth (new default, set via `set_auth_cookie`/`clear_auth_cookie`)
  - Authorization: Bearer <token> header (legacy / API clients)

The dependency `get_current_user` will try the cookie first, then the header.
"""
import os
import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

JWT_SECRET = os.environ.get('JWT_SECRET', 'dev-secret-change-me-please-32chars-min')
JWT_ALG = 'HS256'
JWT_EXP_DAYS = 30

# Cookie config
AUTH_COOKIE_NAME = 'bm_session'
AUTH_COOKIE_MAX_AGE = JWT_EXP_DAYS * 24 * 60 * 60  # seconds
# In preview / production the frontend is served from the same hostname via the
# kubernetes ingress and the backend lives behind /api on that same hostname,
# so SameSite=Lax is sufficient AND keeps cross-site protections.  When the
# admin curl-tests run from another host we still accept Authorization headers.
AUTH_COOKIE_SAMESITE = 'lax'
AUTH_COOKIE_SECURE = True   # preview & prod are https
AUTH_COOKIE_HTTPONLY = True

bearer = HTTPBearer(auto_error=False)


# ---- password helpers ----

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False


# ---- token helpers ----

def create_token(user_id: str, email: str) -> str:
    payload = {
        'sub': user_id,
        'email': email,
        'iat': datetime.now(timezone.utc),
        'exp': datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        return None


# ---- cookie helpers ----

def set_auth_cookie(response: Response, token: str) -> None:
    """Attach the JWT to the response as an httpOnly cookie."""
    response.set_cookie(
        key=AUTH_COOKIE_NAME,
        value=token,
        max_age=AUTH_COOKIE_MAX_AGE,
        httponly=AUTH_COOKIE_HTTPONLY,
        secure=AUTH_COOKIE_SECURE,
        samesite=AUTH_COOKIE_SAMESITE,
        path='/',
    )


def clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(
        key=AUTH_COOKIE_NAME,
        path='/',
        samesite=AUTH_COOKIE_SAMESITE,
        secure=AUTH_COOKIE_SECURE,
    )


# ---- request dependency ----

def _extract_token(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials],
) -> Optional[str]:
    # Prefer cookie (the new secure path).
    cookie_tok = request.cookies.get(AUTH_COOKIE_NAME)
    if cookie_tok:
        return cookie_tok
    # Fall back to Authorization: Bearer <token>
    if creds and creds.credentials:
        return creds.credentials
    return None


async def get_current_user(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
) -> dict:
    token = _extract_token(request, creds)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Missing token')
    data = decode_token(token)
    if not data:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid token')
    return {'id': data['sub'], 'email': data['email']}


async def get_current_user_optional(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
) -> Optional[dict]:
    """Like get_current_user but returns None instead of raising 401."""
    token = _extract_token(request, creds)
    if not token:
        return None
    data = decode_token(token)
    if not data:
        return None
    return {'id': data['sub'], 'email': data['email']}
