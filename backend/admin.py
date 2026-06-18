"""Admin authentication + global app settings.

Admin credentials are configured via env vars (ADMIN_USERNAME / ADMIN_PASSWORD_HASH).
Admin tokens are JWTs with the {kind: 'admin'} claim so they can be told apart from
regular user tokens.
"""
import os
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

ADMIN_USERNAME = os.environ.get('ADMIN_USERNAME', '')
ADMIN_PASSWORD_HASH = os.environ.get('ADMIN_PASSWORD_HASH', '')
JWT_SECRET = os.environ.get('JWT_SECRET', 'dev-secret-change-me-please-32chars-min')
JWT_ALG = 'HS256'
ADMIN_TOKEN_DAYS = 7

# Admin httpOnly cookie config (mirrors the user-session cookie shape in auth.py)
ADMIN_COOKIE_NAME = 'bm_admin_session'
ADMIN_COOKIE_MAX_AGE = ADMIN_TOKEN_DAYS * 24 * 60 * 60
ADMIN_COOKIE_SAMESITE = 'lax'
ADMIN_COOKIE_SECURE = True
ADMIN_COOKIE_HTTPONLY = True

_bearer = HTTPBearer(auto_error=False)

# Settings document id in the app_settings collection
SETTINGS_DOC_ID = 'global'


# ---------- Pydantic models ----------

class AdminLoginReq(BaseModel):
    username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)


class AdminLoginResp(BaseModel):
    token: str
    expires_in_days: int = ADMIN_TOKEN_DAYS


class FeatureFlags(BaseModel):
    image_gen: bool = True
    audio: bool = True
    share_links: bool = True
    vision: bool = True
    pdf: bool = True
    analyze: bool = True
    journal: bool = True
    story: bool = True
    ad: bool = True
    music_video: bool = True


class AppSettings(BaseModel):
    """Global, runtime-tunable settings exposed to all clients."""
    app_name: str = 'BrightMind'
    tagline: str = 'Uniquely You'
    default_mode: str = 'chat'  # chat | journal | story | analyze | vision | pdf | image
    features: FeatureFlags = Field(default_factory=FeatureFlags)
    # Optional per-mode accent overrides in HSL "H S% L%" notation.
    # When empty, frontend falls back to its built-in pop palette.
    accent_overrides: dict = Field(default_factory=dict)
    # Free-form admin message shown in the dashboard (e.g. release notes).
    admin_notice: str = ''
    updated_at: Optional[str] = None
    updated_by: Optional[str] = None


def default_settings_doc() -> dict:
    return AppSettings().model_dump()


# ---------- Token helpers ----------

def _verify_admin_password(password: str) -> bool:
    if not ADMIN_PASSWORD_HASH:
        return False
    try:
        return bcrypt.checkpw(password.encode('utf-8'), ADMIN_PASSWORD_HASH.encode('utf-8'))
    except Exception:
        return False


def create_admin_token(username: str) -> str:
    payload = {
        'sub': username,
        'kind': 'admin',
        'iat': datetime.now(timezone.utc),
        'exp': datetime.now(timezone.utc) + timedelta(days=ADMIN_TOKEN_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def _decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        return None


# ---------- Cookie helpers ----------

def set_admin_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=ADMIN_COOKIE_NAME,
        value=token,
        max_age=ADMIN_COOKIE_MAX_AGE,
        httponly=ADMIN_COOKIE_HTTPONLY,
        secure=ADMIN_COOKIE_SECURE,
        samesite=ADMIN_COOKIE_SAMESITE,
        path='/',
    )


def clear_admin_cookie(response: Response) -> None:
    response.delete_cookie(
        key=ADMIN_COOKIE_NAME,
        path='/',
        samesite=ADMIN_COOKIE_SAMESITE,
        secure=ADMIN_COOKIE_SECURE,
    )


# ---------- Dependencies ----------

def _extract_admin_token(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials],
) -> Optional[str]:
    # Prefer httpOnly cookie; fall back to Authorization: Bearer for legacy clients.
    cookie_tok = request.cookies.get(ADMIN_COOKIE_NAME)
    if cookie_tok:
        return cookie_tok
    if creds and creds.credentials:
        return creds.credentials
    return None


async def require_admin(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials] = Depends(_bearer),
) -> dict:
    token = _extract_admin_token(request, creds)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Missing admin token')
    data = _decode_token(token)
    if not data or data.get('kind') != 'admin':
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Not an admin token')
    return {'username': data['sub']}


def authenticate_admin(req: AdminLoginReq) -> str:
    if not ADMIN_USERNAME or not ADMIN_PASSWORD_HASH:
        raise HTTPException(status_code=503, detail='Admin not configured on this server')
    if req.username.strip().lower() != ADMIN_USERNAME.strip().lower():
        raise HTTPException(status_code=401, detail='Invalid admin credentials')
    if not _verify_admin_password(req.password):
        raise HTTPException(status_code=401, detail='Invalid admin credentials')
    return create_admin_token(ADMIN_USERNAME)
