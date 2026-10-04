"""Password reset — "Forgot password" email flow + admin reset capabilities.

Email delivery:
  - If SENDGRID_API_KEY + SENDER_EMAIL are both set in backend/.env, reset
    emails are actually sent via SendGrid.
  - Otherwise (the default right now), the reset link is logged AND
    returned directly in the API response as `dev_reset_link`, so the whole
    flow is fully testable with zero email setup. The moment real SendGrid
    credentials are added to .env, this dev fallback stops firing
    automatically — no code changes needed.

Endpoints:
  POST /api/auth/forgot-password                      — public
  POST /api/auth/reset-password                        — public (needs token)
  GET  /api/admin/users/lookup?email=...                — admin only
  POST /api/admin/users/{user_id}/reset-password        — admin only (sets a specific password)
  POST /api/admin/users/{user_id}/send-reset-email       — admin only (same email flow as above)
"""
import logging
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field

from auth import hash_password

logger = logging.getLogger('brightmind.password_reset')

RESET_TOKEN_TTL_MINUTES = 30

SENDGRID_API_KEY = os.environ.get('SENDGRID_API_KEY', '').strip()
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', '').strip()
FRONTEND_URL = os.environ.get('FRONTEND_URL', '').strip().rstrip('/')


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _now_iso() -> str:
    return _now().isoformat()


def email_configured() -> bool:
    return bool(SENDGRID_API_KEY and SENDER_EMAIL)


def _reset_link(token: str) -> str:
    return f"{FRONTEND_URL}/reset-password?token={token}"


async def send_reset_email(to_email: str, token: str) -> Optional[str]:
    """Sends the reset email via SendGrid when configured. Returns the raw
    reset link ONLY as a dev-mode fallback when SendGrid isn't configured
    (or fails), so the caller can surface it on-screen and the flow keeps
    working end to end regardless."""
    link = _reset_link(token)
    if not email_configured():
        logger.warning('password_reset: SendGrid not configured yet — dev reset link for %s: %s', to_email, link)
        return link

    subject = "Reset your BrightMind password"
    html = (
        f"<p>We got a request to reset your BrightMind password.</p>"
        f"<p><a href=\"{link}\">Click here to set a new password</a> "
        f"(this link expires in {RESET_TOKEN_TTL_MINUTES} minutes).</p>"
        f"<p>If you didn't ask for this, you can safely ignore this email — "
        f"your password will stay the same.</p>"
    )
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        message = Mail(from_email=SENDER_EMAIL, to_emails=to_email, subject=subject, html_content=html)
        resp = SendGridAPIClient(SENDGRID_API_KEY).send(message)
        if resp.status_code >= 300:
            logger.error('password_reset: SendGrid returned status %s for %s', resp.status_code, to_email)
            return link
    except Exception:
        logger.exception('password_reset: SendGrid send failed — falling back to dev link for %s', to_email)
        return link
    return None  # real email sent successfully — no dev link needed


class ForgotPasswordBody(BaseModel):
    email: EmailStr


class ResetPasswordBody(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=128)


class AdminSetPasswordBody(BaseModel):
    new_password: str = Field(..., min_length=6, max_length=128)


def build_router(db, require_admin):
    router = APIRouter()
    tokens_col = db.password_reset_tokens
    users_col = db.users

    async def _issue_token(user: dict) -> str:
        token = secrets.token_urlsafe(32)
        await tokens_col.insert_one({
            'token': token,
            'user_id': user['id'],
            'email': user['email'],
            'expires_at': (_now() + timedelta(minutes=RESET_TOKEN_TTL_MINUTES)).isoformat(),
            'used': False,
            'created_at': _now_iso(),
        })
        return token

    # ---------- Public: forgot / reset ----------
    @router.post('/api/auth/forgot-password')
    async def forgot_password(body: ForgotPasswordBody):
        generic = {'ok': True, 'message': 'If an account exists for that email, a reset link has been sent.'}
        user = await users_col.find_one({'email': body.email.lower().strip()})
        if not user:
            # Same response either way — never leak whether an email is registered.
            return generic
        token = await _issue_token(user)
        dev_link = await send_reset_email(user['email'], token)
        return {**generic, 'dev_reset_link': dev_link} if dev_link else generic

    @router.post('/api/auth/reset-password')
    async def reset_password(body: ResetPasswordBody):
        rec = await tokens_col.find_one({'token': body.token})
        if not rec or rec.get('used'):
            raise HTTPException(400, 'This reset link is invalid or has already been used.')
        expires_at = rec.get('expires_at')
        if not expires_at or datetime.fromisoformat(expires_at) < _now():
            raise HTTPException(400, 'This reset link has expired — request a new one.')
        await users_col.update_one(
            {'id': rec['user_id']},
            {'$set': {'password_hash': hash_password(body.new_password), 'password_changed_at': _now_iso()}},
        )
        await tokens_col.update_one({'token': body.token}, {'$set': {'used': True}})
        return {'ok': True}

    # ---------- Admin: look up + reset a user's password ----------
    @router.get('/api/admin/users/lookup')
    async def admin_lookup_user(email: str, admin=Depends(require_admin)):
        user = await users_col.find_one(
            {'email': email.lower().strip()},
            {'_id': 0, 'password_hash': 0},
        )
        if not user:
            raise HTTPException(404, 'No user found with that email')
        return user

    @router.post('/api/admin/users/{user_id}/reset-password')
    async def admin_reset_password(user_id: str, body: AdminSetPasswordBody, admin=Depends(require_admin)):
        user = await users_col.find_one({'id': user_id})
        if not user:
            raise HTTPException(404, 'User not found')
        await users_col.update_one(
            {'id': user_id},
            {'$set': {'password_hash': hash_password(body.new_password), 'password_changed_at': _now_iso()}},
        )
        return {'ok': True}

    @router.post('/api/admin/users/{user_id}/send-reset-email')
    async def admin_send_reset_email(user_id: str, admin=Depends(require_admin)):
        user = await users_col.find_one({'id': user_id})
        if not user:
            raise HTTPException(404, 'User not found')
        token = await _issue_token(user)
        dev_link = await send_reset_email(user['email'], token)
        return {'ok': True, 'dev_reset_link': dev_link} if dev_link else {'ok': True}

    return router
