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

# Admin cockpit credentials start out env-var based (ADMIN_USERNAME /
# ADMIN_PASSWORD_HASH), but can be changed at runtime via the self-service
# "change password" endpoint below — the new creds are then stored in this
# single-document collection and take priority over the env vars, with NO
# backend restart required (unlike editing the .env file directly).
ADMIN_AUTH_DOC_ID = 'admin_auth_singleton'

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


class AdminChangePasswordReq(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8)
    new_username: Optional[str] = None  # optional — change the login name too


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
    # Per-studio "under construction" toggle: { studioKey: { frozen: bool, message: str } }.
    # Regular users are shown an Under Construction banner instead of the studio;
    # admins always bypass so they can keep testing/managing a frozen studio.
    frozen_studios: dict = Field(default_factory=dict)
    updated_at: Optional[str] = None
    updated_by: Optional[str] = None


def default_settings_doc() -> dict:
    return AppSettings().model_dump()


# ---------- Token helpers ----------

def _hash_admin_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def _verify_admin_password(password: str, password_hash: str) -> bool:
    if not password_hash:
        return False
    try:
        return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))
    except Exception:
        return False


async def _get_admin_creds(db) -> tuple:
    """Returns (username, password_hash) — a DB-stored override (set via the
    self-service change-password endpoint) always wins over the .env
    defaults, so a password change takes effect immediately with no restart."""
    doc = await db.admin_auth.find_one({'id': ADMIN_AUTH_DOC_ID})
    if doc and doc.get('password_hash'):
        return (doc.get('username') or ADMIN_USERNAME, doc['password_hash'])
    return (ADMIN_USERNAME, ADMIN_PASSWORD_HASH)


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


async def authenticate_admin(req: AdminLoginReq, db) -> str:
    username, password_hash = await _get_admin_creds(db)
    if not username or not password_hash:
        raise HTTPException(status_code=503, detail='Admin not configured on this server')
    if req.username.strip().lower() != username.strip().lower():
        raise HTTPException(status_code=401, detail='Invalid admin credentials')
    if not _verify_admin_password(req.password, password_hash):
        raise HTTPException(status_code=401, detail='Invalid admin credentials')
    return create_admin_token(username)


async def change_admin_password(db, current_admin_username: str, req: AdminChangePasswordReq) -> None:
    """Self-service admin cockpit password (and optional username) change.
    Requires the CURRENT password and an already-valid admin session
    (enforced by the `require_admin` dependency on the endpoint)."""
    username, password_hash = await _get_admin_creds(db)
    if not _verify_admin_password(req.current_password, password_hash):
        raise HTTPException(status_code=401, detail='Current password is incorrect')
    if req.new_password == req.current_password:
        raise HTTPException(status_code=400, detail='New password must be different from the current one')
    new_username = (req.new_username or username or '').strip() or username
    await db.admin_auth.update_one(
        {'id': ADMIN_AUTH_DOC_ID},
        {'$set': {
            'id': ADMIN_AUTH_DOC_ID,
            'username': new_username,
            'password_hash': _hash_admin_password(req.new_password),
            'updated_at': datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
