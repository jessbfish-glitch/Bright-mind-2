"""BrightMind AI Assistant - FastAPI server.

Endpoints:
  Auth:
    POST /api/auth/signup
    POST /api/auth/login
    GET  /api/auth/me

  Conversations:
    GET    /api/conversations
    POST   /api/conversations
    PATCH  /api/conversations/{id}
    DELETE /api/conversations/{id}
    GET    /api/conversations/{id}/messages

  Messaging (per conversation):
    POST /api/conversations/{id}/chat   - JSON {text, model}
    POST /api/conversations/{id}/vision - multipart (image, text, model)
    POST /api/conversations/{id}/pdf    - multipart (pdf, text, model)
    POST /api/conversations/{id}/image  - JSON {prompt, provider}
"""
import asyncio
import logging
import os
import re
from emergentintegrations.llm.chat import LlmChat, UserMessage
import uuid
import base64
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Tuple

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.responses import JSONResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import PyMongoError
from pymongo import ReturnDocument
from pydantic import BaseModel, EmailStr, Field
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from auth import (
    AUTH_COOKIE_NAME,
    create_token,
    decode_token,
    get_current_user,
    hash_password,
    verify_password,
    set_auth_cookie,
    clear_auth_cookie,
)
from admin import (
    AdminLoginReq,
    AdminLoginResp,
    AdminChangePasswordReq,
    AppSettings,
    SETTINGS_DOC_ID,
    authenticate_admin,
    change_admin_password,
    default_settings_doc,
    require_admin,
    set_admin_cookie,
    clear_admin_cookie,
)
from llm_service import (
    analyze_conversation,
    chat_ad,
    chat_analyze_followup,
    chat_journal,
    chat_music_video,
    chat_songwriting,
    chat_pdf,
    chat_story,
    chat_tarot,
    chat_text,
    chat_vision,
    generate_image_gemini,
    generate_image_openai,
    random_prompt,
)

# Tarot data + spreads + 78-card deck (Rider–Waite–Smith primary)
from tarot_data import (
    ALL_CARDS as TAROT_ALL_CARDS,
    SPREADS as TAROT_SPREADS,
    SUITS as TAROT_SUITS,
    HOW_TO_READ as TAROT_HOW_TO_READ,
    draw_spread as tarot_draw_spread,
    draw_custom_spread as tarot_draw_custom,
    resolve_manual_cards as tarot_resolve_manual,
)
from llm_service import TAROT_VOICES
from llm_service import interpret_natal_chart, interpret_spirit_profile
from llm_service import chat_studio_refine
from llm_service import chat_subject
import document_extraction
from llm_service import chat_documents
from llm_common import format_personal_context
from mood_engine import classify_mood
from image_utils import compress_image_bytes
from memory_service import get_memory_digest, update_memory_from_exchange, maybe_recall_search
from songwriting_data import all_options as songwriting_options
from natal_chart import compute_chart as natal_compute_chart, geocode as natal_geocode
from spiritual_data import (
    QUIZ_QUESTIONS as SPIRIT_QUIZ_QUESTIONS,
    score_quiz as spirit_score_quiz,
)

# -------- DB --------
# Defensive env loading: do not raise KeyError at import-time in production.
# If MONGO_URL/DB_NAME aren't injected we still let the app boot and bind to
# port 8001 so the platform's health probes succeed; DB-touching endpoints
# will surface a clear 503 instead of the whole worker crashing.
mongo_url = os.environ.get('MONGO_URL') or 'mongodb://localhost:27017'
db_name = os.environ.get('DB_NAME') or 'brightmind'
if not os.environ.get('MONGO_URL'):
    logging.getLogger('brightmind').warning(
        'MONGO_URL env var is missing; falling back to %s', mongo_url
    )
if not os.environ.get('DB_NAME'):
    logging.getLogger('brightmind').warning(
        'DB_NAME env var is missing; falling back to %s', db_name
    )
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

users_col = db.users
convs_col = db.conversations
msgs_col = db.messages
usage_daily_col = db.usage_daily
templates_col = db.analyze_templates
settings_col = db.app_settings
characters_col = db.characters
relationships_col = db.relationships
voice_memos_col = db.voice_memos
picture_books_col = db.picture_books
contacts_col = db.contacts

# -------- App --------
app = FastAPI(title='BrightMind AI')

# Platform liveness/readiness probe (unprefixed) — Kubernetes/nginx hit /health
# directly, not /api/health. Return 200 without touching the DB so the pod
# stays alive even during transient mongo hiccups.
@app.get('/health')
def _root_health():
    return {'status': 'ok'}

api = APIRouter(prefix='/api')

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s :: %(message)s')
logger = logging.getLogger('brightmind')


# -------- Helpers --------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def make_id() -> str:
    return str(uuid.uuid4())


async def _user_owns_conv(user_id: str, conv_id: str) -> dict:
    conv = await convs_col.find_one({'id': conv_id, 'user_id': user_id}, {'_id': 0})
    if not conv:
        raise HTTPException(status_code=404, detail='Conversation not found')
    return conv


async def _load_history(conv_id: str, limit: int = 50) -> List[dict]:
    """Return chronological [{role, content}] for LLM context.

    Projects only the fields actually used (role, text, created_at) so this
    scan doesn't also pull each message's full `attachments` payload —
    attachments can carry inline base64 image data and dominate document
    size, which turns a routine history load into a multi-hundred-MB scan.

    Cost fix: only the most recent `limit` messages are sent to the LLM.
    Without this, a long-running thread re-sends EVERY message ever sent in
    it on every single new turn — cost grows unbounded with thread length.
    Cross-session memory (the separate Memory Profile digest) is unaffected;
    this only trims how far back the raw thread itself is re-read each time.
    The full thread is still stored and still shown in the UI — only what's
    sent to the model is capped.
    """
    cur = msgs_col.find(
        {'conversation_id': conv_id},
        {'_id': 0, 'role': 1, 'text': 1, 'created_at': 1},
    ).sort('created_at', -1).limit(limit)
    try:
        history = []
        async for m in cur:
            if not m.get('text'):
                continue
            history.append({'role': m['role'], 'content': m['text']})
        history.reverse()
        return history
    except PyMongoError:
        logger.exception('_load_history timed out/failed for conv_id=%s', conv_id)
        raise HTTPException(
            503,
            'This conversation is taking too long to load right now. Please try again in a moment.',
        )


async def _recent_vision_images(conv_id: str, limit: int = 4) -> List[str]:
    """Pull the most recent image(s) already shared in this conversation, as
    plain base64 strings (no data-URI prefix), so a text-only FOLLOW-UP turn
    in Vision mode (e.g. clicking a suggestion chip / prompt with no new
    upload) still has the actual image to look at — not just its own past
    text description of it. Without this, every vision follow-up effectively
    loses the picture and answers "blind"."""
    cur = msgs_col.find(
        {'conversation_id': conv_id, 'attachments.kind': 'image'},
        {'_id': 0, 'attachments': 1},
    ).sort('created_at', -1).limit(limit * 2)  # a little slack since one msg can hold several images
    out: List[str] = []
    async for m in cur:
        for att in (m.get('attachments') or []):
            if att.get('kind') != 'image' or not att.get('data_uri'):
                continue
            uri = att['data_uri']
            b64 = uri.split(',', 1)[1] if ',' in uri else uri
            out.append(b64)
            if len(out) >= limit:
                return out
    return out


async def _load_user_profile(user_id: str) -> dict:
    """Fetch the user's saved natal chart + spirit profile + long-term
    Memory Profile digest so we can inject them into LLM prompts for
    personalization. The memory digest applies across EVERY studio.
    Returns ``{}`` if the user has none of these saved.
    """
    doc = await users_col.find_one(
        {'id': user_id},
        {'_id': 0, 'natal_chart': 1, 'spirit_profile': 1},
    )
    out: dict = {}
    if doc:
        if doc.get('natal_chart'):
            out['natal_chart'] = doc['natal_chart']
        if doc.get('spirit_profile'):
            out['spirit_profile'] = doc['spirit_profile']
    try:
        digest = await get_memory_digest(db, user_id)
        if digest:
            out['memory_digest'] = digest
    except Exception:
        logger.exception('memory: digest load failed')
    return out


async def _load_pet_profile(user_id: str, pet_id: str) -> Optional[dict]:
    """Fetch a saved pet by id (scoped to the user)."""
    if not pet_id:
        return None
    u = await users_col.find_one({'id': user_id}, {'_id': 0, 'pets': 1}) or {}
    for p in (u.get('pets') or []):
        if p.get('id') == pet_id:
            return p
    return None


def _pet_context_block(pet: dict) -> str:
    """Render a compact system-style block the LLM can reference every turn."""
    if not pet:
        return ''
    parts = [f"PET CONTEXT — this whole conversation is about the user's pet."]
    if pet.get('name'):    parts.append(f"• Name: {pet['name']}")
    if pet.get('species'): parts.append(f"• Species: {pet['species']}")
    if pet.get('breed'):   parts.append(f"• Breed: {pet['breed']}")
    if pet.get('age'):     parts.append(f"• Age: {pet['age']}")
    if pet.get('notes'):   parts.append(f"• Notes: {pet['notes']}")
    vs = pet.get('vaccinations') or []
    if vs:
        rows = []
        for v in vs:
            frag = v.get('name') or 'Vaccine'
            if v.get('date'):     frag += f" (given {v['date']})"
            if v.get('next_due'): frag += f" — next due {v['next_due']}"
            rows.append(frag)
        parts.append('• Vaccinations on record: ' + '; '.join(rows))
    parts.append(
        'Always answer as if you know this pet personally. Reference their name and details naturally. '
        'If asked for a care plan, tune it to species/breed/age/vaccinations above. '
        'Never ask the user to re-state basic profile facts you already have here.'
    )
    return '\n'.join(parts)


async def _detect_people_mentions(user_id: str, texts: List[str], exclude_contact_id: Optional[str] = None) -> List[dict]:
    """Lightweight, zero-LLM-cost scan for existing Contacts' first names
    appearing in the given texts, so ANY studio's chat reply can surface a
    'link to this person' suggestion automatically — no per-studio wiring,
    no extra LLM call. Only ever suggests people already saved as Contacts."""
    combined = ' '.join(t for t in texts if t)
    if not combined.strip():
        return []
    try:
        contacts = await contacts_col.find(
            {'user_id': user_id}, {'_id': 0, 'id': 1, 'name': 1},
        ).to_list(length=200)
    except Exception:
        logger.exception('people-mention: contacts fetch failed')
        return []
    mentions: List[dict] = []
    for c in contacts:
        if exclude_contact_id and c.get('id') == exclude_contact_id:
            continue
        name = (c.get('name') or '').strip()
        if not name:
            continue
        first = name.split()[0]
        if len(first) < 2:
            continue
        try:
            if re.search(rf'\b{re.escape(first)}\b', combined, re.IGNORECASE):
                mentions.append({'contact_id': c['id'], 'name': name})
        except re.error:
            continue
        if len(mentions) >= 3:
            break
    return mentions


# ─── Usage Safety Net ────────────────────────────────────────────────────────
# A friendly daily AI-message allowance so no single account (bug, bot, or
# genuinely runaway usage) can silently drain the shared AI credit pool
# before paying subscribers arrive. Generous by design — comfortably covers
# even a "heavy" daily user — this is a backstop, not a throttle on normal
# use. Admins and explicitly-exempted accounts are never capped.
DAILY_AI_MESSAGE_ALLOWANCE = int(os.environ.get('DAILY_AI_MESSAGE_ALLOWANCE', '200'))

# Belt-and-suspenders: always exempt, independent of the is_admin flag /
# ADMIN_EMAILS startup-seeding timing. Case-insensitive.
SAFETY_NET_EXEMPT_EMAILS = {'jessbefish@gmail.com'}


async def _check_daily_allowance(user_id: str) -> None:
    """Call right before anything that triggers an AI call. Raises a
    friendly 429 if this user's allowance for today is used up; does
    nothing (and never blocks) for admins/exempt accounts or if the user
    can't be resolved — this must never be the reason a real request fails
    unexpectedly."""
    try:
        u = await users_col.find_one({'id': user_id}, {'_id': 0, 'is_admin': 1, 'email': 1})
        if not u:
            return
        email = (u.get('email') or '').strip().lower()
        if u.get('is_admin') or email in SAFETY_NET_EXEMPT_EMAILS:
            return
        today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
        result = await usage_daily_col.find_one_and_update(
            {'user_id': user_id, 'date': today},
            {'$inc': {'count': 1}, '$setOnInsert': {'user_id': user_id, 'date': today}},
            upsert=True, return_document=ReturnDocument.AFTER,
        )
        count = (result or {}).get('count', 1)
        if count > DAILY_AI_MESSAGE_ALLOWANCE:
            raise HTTPException(
                429,
                f"You've used today's free AI allowance ({DAILY_AI_MESSAGE_ALLOWANCE} messages) — it "
                "resets at midnight UTC, or upgrade for unlimited access in the meantime.",
            )
    except HTTPException:
        raise
    except Exception:
        logger.exception('usage safety net: allowance check failed (allowing request through)')


async def _save_message(conv_id: str, role: str, text: str = '',
                        attachments: Optional[List[dict]] = None,
                        model: Optional[str] = None,
                        mode: Optional[str] = None,
                        extra: Optional[dict] = None) -> dict:
    if role == 'user':
        conv = await convs_col.find_one({'id': conv_id}, {'_id': 0, 'user_id': 1})
        if conv and conv.get('user_id'):
            await _check_daily_allowance(conv['user_id'])
    msg = {
        'id': make_id(),
        'conversation_id': conv_id,
        'role': role,
        'text': text or '',
        'attachments': attachments or [],
        'model': model,
        'mode': mode,
        'created_at': now_iso(),
    }
    if extra:
        msg.update({k: v for k, v in extra.items() if k not in msg})
    await msgs_col.insert_one(dict(msg))
    await convs_col.update_one(
        {'id': conv_id},
        {'$set': {'updated_at': now_iso()}},
    )
    if role == 'assistant' and (text or '').strip():
        asyncio.create_task(_update_memory_from_conv(conv_id, text, mode))
        # "Living AI Hub" Mood Engine — free, synchronous, no extra LLM call
        # (see mood_engine.py). Attached to every assistant message across
        # every studio endpoint since they all funnel through here.
        try:
            mood, intensity = classify_mood(text)
            msg['mood'] = mood
            msg['mood_intensity'] = intensity
        except Exception:
            logger.exception('mood-engine: classification failed')
        # Synchronous (cheap, no LLM) so the chip can appear immediately in
        # the response the frontend already receives for this turn.
        try:
            conv = await convs_col.find_one({'id': conv_id}, {'_id': 0, 'user_id': 1, 'contact_id': 1})
            if conv and conv.get('user_id'):
                last_user = await msgs_col.find_one(
                    {'conversation_id': conv_id, 'role': 'user'},
                    {'_id': 0, 'text': 1}, sort=[('created_at', -1)],
                )
                mentions = await _detect_people_mentions(
                    conv['user_id'], [text, (last_user or {}).get('text')],
                    exclude_contact_id=conv.get('contact_id'),
                )
                if mentions:
                    msg['people_mentions'] = mentions
        except Exception:
            logger.exception('people-mention: detection failed')
    return msg


async def _update_memory_from_conv(conv_id: str, assistant_text: str, mode: Optional[str] = None):
    """Fire-and-forget hook so EVERY studio's conversation (not just a
    hand-picked few) feeds the user's cross-app Memory Profile. Centralized
    here in _save_message so no individual studio endpoint has to remember
    to wire this up. Never allowed to affect the actual chat response.

    Also feeds a few turns of recent conversation context (not just the
    single latest exchange) so multi-turn specifics — e.g. a schedule or
    dollar amount pieced together across several messages — aren't silently
    dropped just because any single exchange looked like "logistics"."""
    try:
        conv = await convs_col.find_one({'id': conv_id}, {'_id': 0, 'user_id': 1, 'mode': 1})
        if not conv or not conv.get('user_id'):
            return
        recent = await msgs_col.find(
            {'conversation_id': conv_id}, {'_id': 0, 'role': 1, 'text': 1},
        ).sort('created_at', -1).to_list(length=9)
        recent = list(reversed(recent))  # chronological; last item is the assistant_text just saved
        if not recent:
            return
        user_text = ''
        for m in reversed(recent[:-1]):
            if m.get('role') == 'user' and (m.get('text') or '').strip():
                user_text = m['text']
                break
        if not user_text.strip():
            return
        earlier = recent[:-2] if len(recent) > 2 else []
        transcript_lines = []
        for m in earlier[-6:]:
            txt = (m.get('text') or '')[:400]
            if txt:
                role_label = 'User' if m.get('role') == 'user' else 'Assistant'
                transcript_lines.append(f"{role_label}: {txt}")
        recent_transcript = '\n'.join(transcript_lines) if transcript_lines else None
        await update_memory_from_exchange(
            db, conv['user_id'], user_text, assistant_text, mode=mode or conv.get('mode'),
            recent_transcript=recent_transcript,
        )
    except Exception:
        logger.exception('memory: background update failed')


def _serialize_msg(m: dict) -> dict:
    out = {
        'id': m['id'],
        'conversation_id': m['conversation_id'],
        'role': m['role'],
        'text': m.get('text', ''),
        'attachments': m.get('attachments', []),
        'model': m.get('model'),
        'mode': m.get('mode'),
        'created_at': m.get('created_at'),
        'edited_at': m.get('edited_at'),
    }
    # Pass through optional studio-specific metadata so the frontend can
    # branch follow-up behavior (e.g. songwriting kind, tarot voice, story
    # scene cast).
    for key in (
        'songwriting_kind', 'songwriting_params',
        'tarot_spread_id', 'tarot_cards', 'tarot_voice',
        'scene_cast_ids', 'people_mentions',
        'mood', 'mood_intensity',
    ):
        if key in m:
            out[key] = m[key]
    return out


# -------- Schemas --------
class SignupReq(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    name: Optional[str] = None


class LoginReq(BaseModel):
    # `str` (not EmailStr) so we can accept the special "honored guest" alias.
    email: str
    password: str


class ChangePasswordReq(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=6, max_length=128)


class UpdateProfileReq(BaseModel):
    """Account-wide profile fields, currently just `location` — a free-text
    city/region the user opts to share so any studio (Shopping today, more
    later) can tailor results without asking per-page. Empty string clears it."""
    location: Optional[str] = None


# Honored Guest — a shared demo login. Anyone can sign in with
# "honored guest" / "me". Each successful login increments the counter.
# After 5 logins the user is bounced to the paywall like any other free user.
GUEST_EMAIL = 'honoredguest@brightmind.app'
GUEST_ALIASES = {'honored guest', 'honoredguest', 'honored_guest', 'honored.guest', GUEST_EMAIL}
GUEST_FREE_LOGINS = 5

# Credits — a lightweight in-app currency for premium one-off tools (like the
# Notation Studio) that sit on top of the regular subscription. New accounts
# start with a free allotment; admins never spend credits.
DEFAULT_STARTING_CREDITS = 100


def _credits_balance(u: dict) -> int:
    v = u.get('credits')
    return int(v) if v is not None else DEFAULT_STARTING_CREDITS


def _guest_active(u: dict) -> bool:
    """Honored Guest is 'active' for the first N logins."""
    if not u or not u.get('is_guest'):
        return False
    return int(u.get('guest_login_count') or 0) <= GUEST_FREE_LOGINS


class AuthResp(BaseModel):
    token: str
    user: dict


class ConversationCreate(BaseModel):
    title: Optional[str] = 'New chat'
    mode: Optional[str] = None
    pet_id: Optional[str] = None  # optional link to a saved pet — auto-loads its profile into every turn
    genre: Optional[str] = None  # Writing Studio sub-type: 'fiction' | 'memoir' | 'article' (mode='story')


class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    tags: Optional[List[str]] = None
    mode: Optional[str] = None
    genre: Optional[str] = None
    contact_id: Optional[str] = None
    unlink_contact: Optional[bool] = False
    pinned: Optional[bool] = None
    doc_text: Optional[str] = None  # user-edited "document" version, used for the PDF export in Personal Library


class ContactCreate(BaseModel):
    name: str
    relationship_type: Optional[str] = 'Other'
    notes: Optional[str] = ''
    phone: Optional[str] = None


class ContactUpdate(BaseModel):
    name: Optional[str] = None
    relationship_type: Optional[str] = None
    notes: Optional[str] = None
    phone: Optional[str] = None


class ContactSuggestReq(BaseModel):
    conversation_id: str


class ChatReq(BaseModel):
    text: str
    model: Optional[str] = 'gpt-5.1'


class ImageGenReq(BaseModel):
    prompt: str
    provider: str = 'gemini'  # gpt-image-1 is currently unavailable via the LLM proxy (400: model does not exist) — default to the known-working provider until OpenAI image gen is restored


class PictureBookCreateReq(BaseModel):
    conversation_id: str
    book_id: Optional[str] = None   # append target, when append=True
    append: bool = False
    provider: str = 'gemini'  # 'openai' | 'gemini' — see ImageGenReq note above


class AnalyzeParticipant(BaseModel):
    label: str  # e.g. "Person A"
    name: Optional[str] = None
    description: Optional[str] = None  # e.g. "my older sister, 35"


class AnalyzeReq(BaseModel):
    text: str
    model: Optional[str] = 'gpt-5.1'
    participants: Optional[List[AnalyzeParticipant]] = None
    relationship: Optional[str] = None
    user_role: Optional[str] = None
    extra_context: Optional[str] = None


class TemplateBody(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    participants: Optional[List[AnalyzeParticipant]] = None
    relationship_key: Optional[str] = None
    relationship_detail: Optional[str] = None
    relationship: Optional[str] = None
    user_role: Optional[str] = None
    extra_context: Optional[str] = None


# -------- Health --------
@api.get('/')
async def root():
    return {'status': 'ok', 'name': 'BrightMind AI'}


@api.get('/health')
async def health():
    """Liveness probe — does NOT touch the database so the worker can stay
    alive even if mongo is temporarily unreachable. Kubernetes / Nginx
    upstream checks should use this endpoint."""
    return {'status': 'ok'}


@api.get('/health/db')
async def health_db():
    """Readiness probe — verifies the DB is reachable. Returns 503 on failure."""
    try:
        # ping is cheap and doesn't require auth
        await client.admin.command('ping')
        return {'status': 'ok', 'db': db.name}
    except Exception as e:
        logger.exception('health/db ping failed')
        raise HTTPException(status_code=503, detail=f'db unreachable: {e}')


def _user_public_payload(u: dict) -> dict:
    """Return the fields the client needs to make routing/paywall decisions.

    Kept in sync with GET /auth/me so PaywallGate sees the same shape
    regardless of whether the client just logged in or refreshed the tab.
    """
    sub = u.get('subscription') or {}
    payload = {
        'id': u['id'],
        'email': u['email'],
        'name': u.get('name'),
        'is_admin': bool(u.get('is_admin')),
        'is_guest': bool(u.get('is_guest')),
        'credits': _credits_balance(u),
    }
    if u.get('is_guest'):
        used = int(u.get('guest_login_count') or 0)
        is_active = used <= GUEST_FREE_LOGINS
        payload['subscription_status'] = 'guest_trial' if is_active else 'guest_expired'
        payload['subscription_is_active'] = is_active
        payload['guest_logins_used'] = used
        payload['guest_logins_remaining'] = max(0, GUEST_FREE_LOGINS - used)
    else:
        payload['subscription_status'] = sub.get('status') or 'none'
        payload['subscription_is_active'] = sub.get('status') in ('trialing', 'active')
    payload['subscription_trial_end'] = sub.get('trial_end')
    payload['subscription_current_period_end'] = sub.get('current_period_end')
    payload['subscription_cancel_at_period_end'] = bool(sub.get('cancel_at_period_end'))
    return payload


# -------- Auth --------
@api.post('/auth/signup', response_model=AuthResp)
async def signup(body: SignupReq, response: Response):
    if not _site_allows(body.email):
        raise HTTPException(403, PRIVATE_MSG)
    existing = await users_col.find_one({'email': body.email.lower()})
    if existing:
        raise HTTPException(400, 'Email already registered')
    user = {
        'id': make_id(),
        'email': body.email.lower(),
        'name': body.name or body.email.split('@')[0],
        'password_hash': hash_password(body.password),
        # Emails on the ADMIN_EMAILS list get admin (free access) automatically.
        'is_admin': body.email.lower() in ADMIN_EMAILS,
        'credits': DEFAULT_STARTING_CREDITS,
        'created_at': now_iso(),
    }
    await users_col.insert_one(dict(user))
    token = create_token(user['id'], user['email'])
    set_auth_cookie(response, token)
    return {'token': token, 'user': _user_public_payload(user)}


@api.post('/auth/login', response_model=AuthResp)
async def login(body: LoginReq, response: Response):
    raw = (body.email or '').strip().lower()
    # Map the "Honored Guest" alias to the real underlying account.
    if raw in GUEST_ALIASES:
        raw = GUEST_EMAIL
    if not _site_allows(raw):
        raise HTTPException(403, PRIVATE_MSG)
    user = await users_col.find_one({'email': raw})
    if not user or not verify_password(body.password, user['password_hash']):
        raise HTTPException(401, 'Invalid credentials')
    # Track guest usage. We increment BEFORE issuing the token so hitting
    # exactly the 6th login already flips them into paywall territory.
    if user.get('is_guest'):
        r = await users_col.find_one_and_update(
            {'id': user['id']},
            {'$inc': {'guest_login_count': 1}, '$set': {'last_login_at': now_iso()}},
            return_document=True,
        )
        user = r or user
    token = create_token(user['id'], user['email'])
    set_auth_cookie(response, token)
    return {'token': token, 'user': _user_public_payload(user)}


@api.post('/auth/logout')
async def logout(response: Response):
    """Clear the auth cookie."""
    clear_auth_cookie(response)
    return {'ok': True}


@api.post('/auth/change-password')
async def change_password(body: ChangePasswordReq, user=Depends(get_current_user)):
    """Self-service password change for any signed-in account (including the
    5 admin accounts) — requires knowing the CURRENT password. This is the
    in-app replacement for the manual DB reset that used to be the only way
    to recover a lost/rotated password."""
    u = await users_col.find_one({'id': user['id']})
    if not u:
        raise HTTPException(404, 'User not found')
    if not verify_password(body.current_password, u.get('password_hash') or ''):
        raise HTTPException(401, 'Current password is incorrect')
    if body.new_password == body.current_password:
        raise HTTPException(400, 'New password must be different from the current one')
    await users_col.update_one(
        {'id': user['id']},
        {'$set': {'password_hash': hash_password(body.new_password), 'password_changed_at': now_iso()}},
    )
    return {'ok': True}


@api.get('/auth/me')
async def me(user=Depends(get_current_user)):
    u = await users_col.find_one({'id': user['id']}, {'_id': 0, 'password_hash': 0})
    if not u:
        raise HTTPException(404, 'User not found')
    # Attach a lightweight subscription snapshot so the client can gate the UI.
    sub = u.get('subscription') or {}
    # Ensure is_admin and is_guest are always present (default to False if not in DB)
    u['is_admin'] = bool(u.get('is_admin'))
    u['is_guest'] = bool(u.get('is_guest'))
    u['credits'] = _credits_balance(u)
    if u.get('is_guest'):
        used = int(u.get('guest_login_count') or 0)
        remaining = max(0, GUEST_FREE_LOGINS - used)
        # `used <= GUEST_FREE_LOGINS` means "we've just logged in with the 5th
        # free session" is still allowed. The 6th attempt onward is gated.
        is_active = used <= GUEST_FREE_LOGINS
        u['subscription_status'] = 'guest_trial' if is_active else 'guest_expired'
        u['subscription_is_active'] = is_active
        u['guest_logins_used'] = used
        u['guest_logins_remaining'] = remaining
    else:
        u['subscription_status'] = sub.get('status') or 'none'
        u['subscription_is_active'] = sub.get('status') in ('trialing', 'active')
    u['subscription_trial_end'] = sub.get('trial_end')
    u['subscription_current_period_end'] = sub.get('current_period_end')
    u['subscription_cancel_at_period_end'] = bool(sub.get('cancel_at_period_end'))
    return u


class StudioOrderReq(BaseModel):
    order: list[str] = Field(max_length=40)


@api.put('/auth/studio-order')
async def save_studio_order(body: StudioOrderReq, user=Depends(get_current_user)):
    """Remember the user's preferred studio card order (per account)."""
    order = [''.join(c for c in k if c.isalnum() or c in '-_')[:40] for k in body.order]
    order = [k for i, k in enumerate(order) if k and k not in order[:i]]
    await users_col.update_one({'id': user['id']}, {'$set': {'studio_order': order}})
    return {'ok': True, 'order': order}


class StudioModelReq(BaseModel):
    studio: str = Field(min_length=1, max_length=40)
    model: str = Field(min_length=1, max_length=60)


@api.put('/auth/studio-model')
async def save_studio_model(body: StudioModelReq, user=Depends(get_current_user)):
    """Remember the AI model last picked in a studio (per account)."""
    key = ''.join(c for c in body.studio if c.isalnum() or c in '-_')
    if not key:
        raise HTTPException(400, 'Invalid studio')
    await users_col.update_one({'id': user['id']}, {'$set': {f'studio_models.{key}': body.model}})
    return {'ok': True, 'studio': key, 'model': body.model}


@api.patch('/auth/profile')
async def update_profile(body: UpdateProfileReq, user=Depends(get_current_user)):
    """Update account-wide profile fields (currently just `location`)."""
    updates = {}
    if body.location is not None:
        updates['location'] = body.location.strip()[:120]
    if updates:
        await users_col.update_one({'id': user['id']}, {'$set': updates})
    u = await users_col.find_one({'id': user['id']}, {'_id': 0, 'password_hash': 0})
    if not u:
        raise HTTPException(404, 'User not found')
    return u


# -------- Credits (lightweight currency for one-off premium tools) --------
class CreditsSpendReq(BaseModel):
    amount: int = Field(..., gt=0, le=1000)
    reason: Optional[str] = None


@api.get('/credits/me')
async def credits_me(user=Depends(get_current_user)):
    u = await users_col.find_one({'id': user['id']}, {'_id': 0, 'credits': 1, 'is_admin': 1})
    if u is None:
        raise HTTPException(404, 'User not found')
    if u.get('is_admin'):
        return {'credits': None, 'unlimited': True}
    return {'credits': _credits_balance(u), 'unlimited': False}


# -------- Usage Safety Net (friendly daily AI allowance) --------
@api.get('/usage/today')
async def usage_today(user=Depends(get_current_user)):
    u = await users_col.find_one({'id': user['id']}, {'_id': 0, 'is_admin': 1, 'email': 1})
    email = (u.get('email') or '').strip().lower() if u else ''
    if u and (u.get('is_admin') or email in SAFETY_NET_EXEMPT_EMAILS):
        return {'unlimited': True, 'used': 0, 'limit': None, 'remaining': None}
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    rec = await usage_daily_col.find_one({'user_id': user['id'], 'date': today}, {'_id': 0, 'count': 1})
    used = (rec or {}).get('count', 0)
    return {
        'unlimited': False, 'used': used, 'limit': DAILY_AI_MESSAGE_ALLOWANCE,
        'remaining': max(0, DAILY_AI_MESSAGE_ALLOWANCE - used),
    }


@api.post('/credits/spend')
async def credits_spend(body: CreditsSpendReq, user=Depends(get_current_user)):
    """Atomically deduct credits for a premium one-off tool (e.g. the
    Notation Studio). Admins bypass the charge entirely (unlimited access)."""
    u = await users_col.find_one({'id': user['id']}, {'_id': 0, 'credits': 1, 'is_admin': 1})
    if u is None:
        raise HTTPException(404, 'User not found')
    if u.get('is_admin'):
        return {'ok': True, 'credits': None, 'unlimited': True}

    current = _credits_balance(u)
    if current < body.amount:
        raise HTTPException(402, detail={
            'error': 'insufficient_credits',
            'credits': current,
            'required': body.amount,
        })

    # Optimistic-concurrency update: only succeeds if the balance we read is
    # still the balance in the DB, guarding against two simultaneous spends.
    filt = {'id': user['id'], 'credits': current} if 'credits' in u else \
           {'id': user['id'], 'credits': {'$exists': False}}
    result = await users_col.find_one_and_update(
        filt,
        {'$set': {'credits': current - body.amount}},
        return_document=True,
        projection={'_id': 0, 'credits': 1},
    )
    if result is None:
        # Someone else spent it first — re-check for a clean error message.
        fresh = await users_col.find_one({'id': user['id']}, {'_id': 0, 'credits': 1})
        fresh_bal = _credits_balance(fresh or {})
        raise HTTPException(402, detail={
            'error': 'insufficient_credits',
            'credits': fresh_bal,
            'required': body.amount,
        })
    new_balance = _credits_balance(result)
    logger.info('credits spent: user=%s amount=%s reason=%s balance=%s', user['id'], body.amount, body.reason, new_balance)
    return {'ok': True, 'credits': new_balance, 'unlimited': False}


# -------- Conversations --------
@api.get('/conversations')
async def list_conversations(user=Depends(get_current_user)):
    cur = (
        convs_col.find({'user_id': user['id']}, {'_id': 0})
        .sort('updated_at', -1)
        .limit(500)  # safety cap; UI paginates client-side
    )
    return [c async for c in cur]


@api.post('/conversations')
async def create_conversation(body: ConversationCreate, user=Depends(get_current_user)):
    conv = {
        'id': make_id(),
        'user_id': user['id'],
        'title': body.title or 'New chat',
        'mode': (body.mode or 'chat'),
        'created_at': now_iso(),
        'updated_at': now_iso(),
    }
    if body.genre:
        conv['genre'] = body.genre
    if body.pet_id:
        # Validate that the pet belongs to this user before storing the link.
        u = await users_col.find_one({'id': user['id']}, {'_id': 0, 'pets': 1}) or {}
        if any(p.get('id') == body.pet_id for p in (u.get('pets') or [])):
            conv['pet_id'] = body.pet_id
    await convs_col.insert_one(dict(conv))
    return conv


@api.patch('/conversations/{conv_id}')
async def update_conversation(conv_id: str, body: ConversationUpdate, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    updates = {'updated_at': now_iso()}
    if body.title is not None:
        updates['title'] = body.title[:120]
    if body.genre is not None:
        updates['genre'] = body.genre
    if body.tags is not None:
        # Normalize & dedupe tags
        tags = [t.strip().lower()[:32] for t in body.tags if t and t.strip()]
        seen = set()
        clean = []
        for t in tags:
            if t and t not in seen:
                seen.add(t)
                clean.append(t)
        updates['tags'] = clean[:12]
    if body.unlink_contact:
        updates['contact_id'] = None
    elif body.contact_id is not None:
        contact = await contacts_col.find_one({'id': body.contact_id, 'user_id': user['id']})
        if not contact:
            raise HTTPException(404, 'Contact not found')
        updates['contact_id'] = body.contact_id
    if body.pinned is not None:
        updates['pinned'] = body.pinned
    if body.doc_text is not None:
        updates['doc_text'] = body.doc_text[:200000]
    await convs_col.update_one({'id': conv_id, 'user_id': user['id']}, {'$set': updates})
    conv = await convs_col.find_one({'id': conv_id}, {'_id': 0})
    return conv


@api.delete('/conversations/{conv_id}')
async def delete_conversation(conv_id: str, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    await convs_col.delete_one({'id': conv_id, 'user_id': user['id']})
    await msgs_col.delete_many({'conversation_id': conv_id})
    return {'ok': True}


@api.get('/conversations/{conv_id}/messages')
async def list_messages(conv_id: str, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    cur = (
        msgs_col.find({'conversation_id': conv_id}, {'_id': 0})
        .sort('created_at', 1)
        .limit(2000)  # safety cap on per-thread history
    )
    return [_serialize_msg(m) async for m in cur]


# -------- Messaging --------
async def _autotitle_if_needed(conv: dict, user_text: str):
    if conv.get('title') in (None, '', 'New chat'):
        title = (user_text or '').strip().split('\n')[0][:60] or 'New chat'
        await convs_col.update_one({'id': conv['id']}, {'$set': {'title': title}})


@api.post('/conversations/{conv_id}/chat')
async def post_chat(conv_id: str, body: ChatReq, user=Depends(get_current_user)):
    conv = await _user_owns_conv(user['id'], conv_id)
    if not body.text.strip():
        raise HTTPException(400, 'Empty message')
    history = await _load_history(conv_id)
    user_msg = await _save_message(conv_id, 'user', body.text, mode='chat', model=body.model)
    # If this conversation is linked to a saved pet, quietly inject the pet
    # profile so every turn stays grounded in that pet's details.
    prompt_text = body.text
    if conv.get('pet_id'):
        pet = await _load_pet_profile(user['id'], conv['pet_id'])
        block = _pet_context_block(pet) if pet else ''
        if block:
            prompt_text = f"{block}\n\n---\nUser: {body.text}"
    if conv.get('subject_context'):
        # Continued from an "Ask about…" bar — keep the original page's details in view.
        prompt_text = f"Background about {conv.get('subject_label') or 'this topic'}:\n{conv['subject_context']}\n\n---\nUser: {prompt_text}"
    try:
        user_profile = await _load_user_profile(user['id'])
        # "Pull up every mention of X" — if this message is a recall request,
        # ground the reply in an actual search of their message history
        # instead of letting the model guess from the summarized digest.
        recall_block = await maybe_recall_search(db, user['id'], body.text, model_key=body.model)
        if recall_block:
            user_profile = dict(user_profile)
            user_profile['memory_digest'] = (user_profile.get('memory_digest') or '') + recall_block
        reply = await chat_text(
            conv_id, history, prompt_text, model_key=body.model, user_profile=user_profile,
            mode=conv.get('mode'),
        )
    except Exception as e:
        logger.exception('chat_text failed')
        raise HTTPException(500, f'LLM error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=body.model, mode='chat')
    await _autotitle_if_needed(conv, body.text)
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


@api.post('/conversations/{conv_id}/vision')
async def post_vision(
    conv_id: str,
    image: Optional[UploadFile] = File(None),          # legacy single-image field
    images: List[UploadFile] = File(default_factory=list),  # preferred plural field
    text: str = Form(''),
    model: str = Form('gpt-5.1'),
    user=Depends(get_current_user),
):
    conv = await _user_owns_conv(user['id'], conv_id)
    # Merge legacy single + new list; cap at 50.
    files: List[UploadFile] = []
    if image is not None and image.filename:
        files.append(image)
    for f in (images or []):
        if f and f.filename:
            files.append(f)
    if len(files) > 50:
        raise HTTPException(400, 'Max 50 images at once')

    reused_prior_images = False
    if not files:
        # No NEW upload — this is a text-only FOLLOW-UP turn (e.g. a
        # suggestion chip or a prompt-library click while already working on
        # an image in this conversation). Instead of blocking the user or
        # answering "blind", pull the most recently shared image(s) in this
        # same conversation forward so the model can still actually see them.
        carried = await _recent_vision_images(conv_id, limit=4)
        if not carried:
            raise HTTPException(400, 'Attach at least one image')
        if not text.strip():
            raise HTTPException(400, 'Add a question or instruction about the image')
        image_bytes: List[bytes] = []
        image_attachments: List[dict] = []
        images_b64 = carried
        reused_prior_images = True
    else:
        image_bytes = []
        image_attachments = []
        for f in files:
            raw = await f.read()
            if len(raw) > 8 * 1024 * 1024:
                raise HTTPException(400, f'Image too large (max 8MB each): {f.filename}')
            raw, content_type = compress_image_bytes(raw, f.content_type or 'image/png')
            image_bytes.append(raw)
            b64 = base64.b64encode(raw).decode('utf-8')
            data_uri = f'data:{content_type};base64,{b64}'
            image_attachments.append({'kind': 'image', 'data_uri': data_uri, 'name': f.filename})
        images_b64 = [base64.b64encode(b).decode('utf-8') for b in image_bytes]

    history = await _load_history(conv_id, limit=20)  # cost: lighter studio, shallow context is enough
    display_text = text or ('(images)' if len(files) > 1 else ('(image)' if files else '(continuing on the same image)'))
    user_msg = await _save_message(
        conv_id, 'user', display_text,
        attachments=image_attachments,
        mode='vision', model=model,
        extra={'reused_prior_images': True} if reused_prior_images else None,
    )
    try:
        # Pet context injection: keep every vision turn grounded if this conv is linked to a saved pet.
        prompt_text = text
        if conv.get('pet_id'):
            pet = await _load_pet_profile(user['id'], conv['pet_id'])
            block = _pet_context_block(pet) if pet else ''
            if block:
                prompt_text = f"{block}\n\n---\n{text or 'Describe what you see about this pet.'}"
        reply = await chat_vision(
            conv_id, history, prompt_text,
            image_b64=None, images_b64=images_b64, model_key=model,
            user_profile=await _load_user_profile(user['id']),
            mode=conv.get('mode'),
        )
    except Exception as e:
        logger.exception('chat_vision failed')
        raise HTTPException(500, f'Vision error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='vision')
    await _autotitle_if_needed(conv, text or ('Images analysis' if len(files) > 1 else 'Image analysis'))
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


@api.post('/conversations/{conv_id}/pdf')
async def post_pdf(
    conv_id: str,
    pdf: Optional[UploadFile] = File(None),                       # legacy single-PDF field — kept for old clients
    documents: List[UploadFile] = File(default_factory=list),     # new: up to 50 mixed PDF/DOCX/TXT files
    images: List[UploadFile] = File(default_factory=list),        # images can ride along in the same batch
    text: str = Form(''),
    model: str = Form('gemini-2.5-pro'),
    user=Depends(get_current_user),
):
    """Bulk document + image analysis (the "Documents" room). Accepts up to
    50 files total across `documents` (PDF/DOCX/TXT) and `images`, extracts
    text server-side, internally batches large sets (see chat_documents /
    llm_service.py) so a big upload never blows a context limit or 500s, and
    skips unreadable files individually instead of failing the whole batch.
    """
    conv = await _user_owns_conv(user['id'], conv_id)

    doc_files: List[UploadFile] = list(documents or [])
    if pdf is not None and pdf.filename:
        doc_files.append(pdf)
    img_files = [f for f in (images or []) if f and f.filename]
    doc_files = [f for f in doc_files if f and f.filename]

    total = len(doc_files) + len(img_files)
    if total == 0:
        raise HTTPException(400, 'Attach at least one document or image')
    if total > 50:
        raise HTTPException(400, f'Max 50 files at once (you attached {total})')

    extracted_docs: List[dict] = []       # [{'name': str, 'text': str}]
    failed: List[dict] = []               # [{'name': str, 'error': str}]
    attachments: List[dict] = []

    for f in doc_files:
        raw = await f.read()
        try:
            doc_text = document_extraction.extract_text(f.filename, f.content_type or '', raw)
            extracted_docs.append({'name': f.filename, 'text': doc_text})
            attachments.append({'kind': 'pdf', 'name': f.filename, 'size': len(raw)})
        except ValueError as e:
            failed.append({'name': f.filename, 'error': str(e)})

    image_attachments: List[dict] = []
    images_b64: List[str] = []
    for f in img_files:
        raw = await f.read()
        if len(raw) > 8 * 1024 * 1024:
            failed.append({'name': f.filename, 'error': f'"{f.filename}" is too large (max 8MB per image)'})
            continue
        raw, content_type = compress_image_bytes(raw, f.content_type or 'image/png')
        b64 = base64.b64encode(raw).decode('utf-8')
        images_b64.append(b64)
        data_uri = f'data:{content_type};base64,{b64}'
        image_attachments.append({'kind': 'image', 'data_uri': data_uri, 'name': f.filename})

    if not extracted_docs and not images_b64:
        # Every single file failed — a clear 400 explaining why, never a 500.
        detail = '; '.join(e['error'] for e in failed[:5]) or 'Could not read any of the attached files'
        raise HTTPException(400, detail)

    attachments.extend(image_attachments)
    names_summary = ', '.join(a['name'] for a in attachments[:5]) + (f' (+{len(attachments) - 5} more)' if len(attachments) > 5 else '')
    history = await _load_history(conv_id, limit=20)  # cost: lighter studio, shallow context is enough
    user_msg = await _save_message(
        conv_id, 'user', text or f'Analyze {names_summary}',
        attachments=attachments, mode='pdf', model=model,
        extra={'failed_files': failed} if failed else None,
    )
    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_documents(
            conv_id, history, text, extracted_docs,
            images_b64=images_b64 or None, model_key=model, user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_documents failed')
        raise HTTPException(500, f'Document analysis error: {e}')
    if failed:
        skipped_note = '\n\n---\n*Couldn\'t read: ' + '; '.join(f"{e['name']} ({e['error']})" for e in failed) + '*'
        reply = reply + skipped_note
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='pdf')
    await _autotitle_if_needed(conv, text or names_summary or 'Document analysis')
    return {
        'user': _serialize_msg(user_msg),
        'assistant': _serialize_msg(assistant_msg),
        'failed': failed,
    }


@api.post('/conversations/{conv_id}/image')
async def post_image_gen(conv_id: str, body: ImageGenReq, user=Depends(get_current_user)):
    conv = await _user_owns_conv(user['id'], conv_id)
    if not body.prompt.strip():
        raise HTTPException(400, 'Empty prompt')
    user_msg = await _save_message(conv_id, 'user', body.prompt, mode='image', model=body.provider)
    try:
        if body.provider == 'gemini':
            img_b64 = await generate_image_gemini(body.prompt)
        else:
            img_b64 = await generate_image_openai(body.prompt)
    except Exception as e:
        logger.exception('image gen failed')
        raise HTTPException(500, f'Image gen error: {e}')
    data_uri = f'data:image/png;base64,{img_b64}'
    assistant_msg = await _save_message(
        conv_id, 'assistant',
        f'Generated image with {body.provider}.',
        attachments=[{'kind': 'image', 'data_uri': data_uri, 'name': f'{body.provider}-generated.png'}],
        model=body.provider, mode='image',
    )
    await _autotitle_if_needed(conv, body.prompt)
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


# -------- Picture Books (Writing Studio → illustrated flip-book) --------
DEFAULT_BOOK_STYLE = 'warm, gentle storybook watercolor illustration, soft colors, simple friendly shapes'
_BOOK_BG_TASKS: set = set()  # keep strong refs so asyncio doesn't GC running tasks


def _serialize_book(b: dict) -> dict:
    b = dict(b)
    b.pop('_id', None)
    return b


async def _plan_book_pages(story_text: str, style_hint: str) -> List[dict]:
    """Ask the LLM to split story text into picture-book-sized pages, each with
    its own short illustration prompt written in a consistent art style."""
    words = len(story_text.split())
    target_pages = max(4, min(16, round(words / 110) or 4))
    sys_msg = (
        "You are a children's-picture-book editor. Split the given story text into "
        f"exactly {target_pages} picture-book pages, in order. Each page is a short, vivid "
        "beat of the story (1-3 sentences), staying as close to the author's own words as "
        "possible — light edits for pacing are fine, don't invent new plot. For every page "
        "also write a short, concrete illustration prompt describing what to draw for that "
        f"page, all written in this SAME consistent art style: \"{style_hint}\".\n\n"
        'Return STRICT JSON only, no prose, no markdown fence:\n'
        '{"pages": [{"text": "<page text>", "illustration_prompt": "<image prompt>"}]}'
    )
    chat = LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
        session_id=f'bookplan-{make_id()}',
        system_message=sys_msg,
    ).with_model('gemini', 'gemini-2.5-flash')
    reply = await chat.send_message(UserMessage(text=story_text[:14000]))
    raw = (reply or '').strip()
    if raw.startswith('```'):
        raw = raw.strip('`')
        if raw.lower().startswith('json'):
            raw = raw[4:].lstrip()
    try:
        data = json.loads(raw)
    except Exception:
        start, end = raw.find('{'), raw.rfind('}')
        if start >= 0 and end > start:
            data = json.loads(raw[start:end + 1])
        else:
            raise ValueError('Could not parse picture book plan')
    return data.get('pages') or []


async def _gen_one_page_image(prompt: str, provider: str) -> Optional[str]:
    try:
        if provider == 'gemini':
            return await generate_image_gemini(prompt)
        return await generate_image_openai(prompt)
    except Exception:
        logger.exception('picture book page image failed')
        return None


async def _run_book_generation(book_id: str, story_text: str, style_hint: str,
                                provider: str, start_order: int):
    """Background job: plan pages, then generate all page images CONCURRENTLY
    (so a 4-16 page book finishes in ~one image's worth of time, not N times
    that) and stream results into Mongo as they land so the client can poll
    and render pages progressively instead of waiting on one giant request."""
    try:
        pages_plan = await _plan_book_pages(story_text, style_hint)
        if not pages_plan:
            raise ValueError('The model returned no pages')
        skeleton = [{
            'id': make_id(),
            'text': (p.get('text') or '').strip(),
            'illustration_prompt': (p.get('illustration_prompt') or '').strip(),
            'image_data_uri': None,
            'status': 'pending',
            'order': start_order + i,
        } for i, p in enumerate(pages_plan)]
        await picture_books_col.update_one(
            {'id': book_id},
            {'$push': {'pages': {'$each': skeleton}}, '$set': {'updated_at': now_iso()}},
        )

        sem = asyncio.Semaphore(4)  # cap concurrent image calls to be provider-friendly

        async def _fill(page):
            async with sem:
                prompt = page['illustration_prompt'] or page['text']
                img_b64 = await _gen_one_page_image(prompt, provider) if prompt else None
                await picture_books_col.update_one(
                    {'id': book_id, 'pages.id': page['id']},
                    {'$set': {
                        'pages.$.image_data_uri': f'data:image/png;base64,{img_b64}' if img_b64 else None,
                        'pages.$.status': 'ready' if img_b64 else 'failed',
                        'updated_at': now_iso(),
                    }},
                )

        await asyncio.gather(*[_fill(p) for p in skeleton])
        await picture_books_col.update_one({'id': book_id}, {'$set': {'status': 'ready', 'updated_at': now_iso()}})
    except Exception:
        logger.exception('picture book generation failed for %s', book_id)
        await picture_books_col.update_one({'id': book_id}, {'$set': {'status': 'error', 'updated_at': now_iso()}})


@api.post('/picture-books')
async def create_or_extend_picture_book(body: PictureBookCreateReq, user=Depends(get_current_user)):
    conv = await _user_owns_conv(user['id'], body.conversation_id)
    msgs = await msgs_col.find(
        {'conversation_id': body.conversation_id}, {'_id': 0},
    ).sort('created_at', 1).to_list(length=1000)
    story_text = '\n\n'.join(
        (m.get('text') or '') for m in msgs if m.get('role') == 'assistant' and m.get('text')
    ).strip()
    if not story_text:
        raise HTTPException(400, 'This conversation has no story text yet to illustrate')

    existing = None
    if body.append and body.book_id:
        existing = await picture_books_col.find_one({'id': body.book_id, 'user_id': user['id']})
        if not existing:
            raise HTTPException(404, 'Picture book not found')

    style_hint = (existing or {}).get('style_hint') or DEFAULT_BOOK_STYLE
    start_order = len(existing.get('pages') or []) if existing else 0
    now = now_iso()

    if existing:
        book_id = existing['id']
        await picture_books_col.update_one({'id': book_id}, {'$set': {'status': 'generating', 'updated_at': now}})
    else:
        book_id = make_id()
        book = {
            'id': book_id,
            'user_id': user['id'],
            'conversation_id': body.conversation_id,
            'title': conv.get('title') or 'My Picture Book',
            'style_hint': style_hint,
            'status': 'generating',
            'pages': [],
            'created_at': now,
            'updated_at': now,
        }
        await picture_books_col.insert_one(dict(book))

    # Kick off generation in the background and return immediately — the
    # client polls GET /picture-books/{id} and renders pages as they arrive.
    task = asyncio.create_task(
        _run_book_generation(book_id, story_text, style_hint, body.provider, start_order)
    )
    _BOOK_BG_TASKS.add(task)
    task.add_done_callback(_BOOK_BG_TASKS.discard)

    book = await picture_books_col.find_one({'id': book_id}, {'_id': 0})
    return _serialize_book(book)


@api.get('/picture-books')
async def list_picture_books(conversation_id: Optional[str] = None, user=Depends(get_current_user)):
    q = {'user_id': user['id']}
    if conversation_id:
        q['conversation_id'] = conversation_id
    books = await picture_books_col.find(q, {'_id': 0}).sort('updated_at', -1).to_list(length=200)
    out = []
    for b in books:
        pages = b.pop('pages', []) or []
        b['pages_count'] = len(pages)
        out.append(b)
    return out


@api.get('/picture-books/{book_id}')
async def get_picture_book(book_id: str, user=Depends(get_current_user)):
    book = await picture_books_col.find_one({'id': book_id, 'user_id': user['id']}, {'_id': 0})
    if not book:
        raise HTTPException(404, 'Picture book not found')
    return book


@api.delete('/picture-books/{book_id}')
async def delete_picture_book(book_id: str, user=Depends(get_current_user)):
    await picture_books_col.delete_one({'id': book_id, 'user_id': user['id']})
    return {'ok': True}


# -------- People / Contacts memory (lives inside Analysis Studio) --------
def _serialize_contact(c: dict) -> dict:
    c = dict(c)
    c.pop('_id', None)
    return c


async def _require_contact(contact_id: str, user_id: str) -> dict:
    contact = await contacts_col.find_one({'id': contact_id, 'user_id': user_id})
    if not contact:
        raise HTTPException(404, 'Contact not found')
    return contact


@api.get('/contacts')
async def list_contacts(user=Depends(get_current_user)):
    contacts = await contacts_col.find({'user_id': user['id']}, {'_id': 0}).sort('updated_at', -1).to_list(length=500)
    if contacts:
        ids = [c['id'] for c in contacts]
        counts = await convs_col.aggregate([
            {'$match': {'user_id': user['id'], 'contact_id': {'$in': ids}}},
            {'$group': {'_id': '$contact_id', 'count': {'$sum': 1}}},
        ]).to_list(length=len(ids))
        count_map = {c['_id']: c['count'] for c in counts}
        for c in contacts:
            c['linked_conversations_count'] = count_map.get(c['id'], 0)
    return contacts


@api.post('/contacts')
async def create_contact(body: ContactCreate, user=Depends(get_current_user)):
    if not body.name or not body.name.strip():
        raise HTTPException(400, 'Name is required')
    now = now_iso()
    contact = {
        'id': make_id(),
        'user_id': user['id'],
        'name': body.name.strip()[:80],
        'relationship_type': (body.relationship_type or 'Other')[:40],
        'notes': (body.notes or '')[:2000],
        'phone': body.phone,
        'breakdown_text': None,
        'breakdown_updated_at': None,
        'created_at': now,
        'updated_at': now,
    }
    await contacts_col.insert_one(dict(contact))
    return _serialize_contact(contact)


@api.get('/contacts/{contact_id}')
async def get_contact(contact_id: str, user=Depends(get_current_user)):
    contact = await contacts_col.find_one({'id': contact_id, 'user_id': user['id']}, {'_id': 0})
    if not contact:
        raise HTTPException(404, 'Contact not found')
    convs = await convs_col.find(
        {'user_id': user['id'], 'contact_id': contact_id}, {'_id': 0},
    ).sort('updated_at', -1).to_list(length=200)
    contact['linked_conversations'] = [
        {'id': c['id'], 'title': c.get('title'), 'mode': c.get('mode'), 'updated_at': c.get('updated_at')}
        for c in convs
    ]
    return contact


@api.patch('/contacts/{contact_id}')
async def update_contact(contact_id: str, body: ContactUpdate, user=Depends(get_current_user)):
    await _require_contact(contact_id, user['id'])
    updates = {'updated_at': now_iso()}
    if body.name is not None and body.name.strip():
        updates['name'] = body.name.strip()[:80]
    if body.relationship_type is not None:
        updates['relationship_type'] = body.relationship_type[:40]
    if body.notes is not None:
        updates['notes'] = body.notes[:2000]
    if body.phone is not None:
        updates['phone'] = body.phone
    await contacts_col.update_one({'id': contact_id}, {'$set': updates})
    return await get_contact(contact_id, user)


@api.delete('/contacts/{contact_id}')
async def delete_contact(contact_id: str, user=Depends(get_current_user)):
    await contacts_col.delete_one({'id': contact_id, 'user_id': user['id']})
    await convs_col.update_many({'user_id': user['id'], 'contact_id': contact_id}, {'$set': {'contact_id': None}})
    return {'ok': True}


@api.post('/contacts/suggest')
async def suggest_contacts(body: ContactSuggestReq, user=Depends(get_current_user)):
    """Look at a conversation's text and suggest first names of people it
    seems to be ABOUT — the user still has to confirm before anything links."""
    await _user_owns_conv(user['id'], body.conversation_id)
    msgs = await msgs_col.find(
        {'conversation_id': body.conversation_id}, {'_id': 0},
    ).sort('created_at', 1).to_list(length=200)
    text = '\n'.join((m.get('text') or '')[:600] for m in msgs)[:8000].strip()
    if not text:
        return {'names': []}
    existing = await contacts_col.find({'user_id': user['id']}, {'_id': 0, 'name': 1}).to_list(length=200)
    existing_names = [c['name'] for c in existing]
    sys_msg = (
        "You help identify which real person (first name only) a conversation is ABOUT — e.g. a "
        "partner, parent, friend, or coworker being discussed. Do NOT include the app user "
        "themself. If a name matches one of these existing contacts (case-insensitive), reuse "
        f"that exact spelling: {', '.join(existing_names) if existing_names else '(none yet)'}.\n"
        'Return STRICT JSON only: {"names": ["Name1", "Name2"]} — at most 3, best guess first. '
        'If genuinely unclear, return {"names": []}. No prose, no markdown fence.'
    )
    chat = LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
        session_id=f'suggest-{make_id()}',
        system_message=sys_msg,
    ).with_model('gemini', 'gemini-2.5-flash')
    names = []
    try:
        reply = await chat.send_message(UserMessage(text=text))
        raw = (reply or '').strip().strip('`')
        if raw.lower().startswith('json'):
            raw = raw[4:].lstrip()
        start, end = raw.find('{'), raw.rfind('}')
        data = json.loads(raw[start:end + 1]) if start >= 0 and end > start else {}
        names = [n for n in (data.get('names') or []) if isinstance(n, str) and n.strip()][:3]
    except Exception:
        logger.exception('contact suggest failed')
    return {'names': names}


@api.post('/contacts/{contact_id}/breakdown')
async def generate_contact_breakdown(contact_id: str, user=Depends(get_current_user)):
    contact = await _require_contact(contact_id, user['id'])
    convs = await convs_col.find(
        {'user_id': user['id'], 'contact_id': contact_id}, {'_id': 0},
    ).to_list(length=200)
    if not convs:
        raise HTTPException(400, 'No conversations are linked to this person yet')
    conv_ids = [c['id'] for c in convs]
    msgs = await msgs_col.find(
        {'conversation_id': {'$in': conv_ids}}, {'_id': 0},
    ).sort('created_at', 1).to_list(length=2000)
    corpus = '\n\n---\n\n'.join((m.get('text') or '')[:1200] for m in msgs if m.get('text'))[:16000]
    if not corpus.strip():
        raise HTTPException(400, 'Not enough content yet to build a breakdown')
    sys_msg = (
        f"You are a warm, emotionally intelligent relationship coach. Below are excerpts from the "
        f"user's private conversations about a person named {contact['name']} "
        f"(relationship: {contact.get('relationship_type') or 'Other'}). Write a short, honest, "
        "compassionate breakdown of this relationship for the user's eyes only: (1) a one-line "
        "overall read on where things stand, (2) 2-4 patterns you notice (positive or concerning), "
        "(3) one gentle, practical suggestion. Keep it warm and non-clinical, under 180 words, plain "
        "text with short paragraphs — no markdown headers."
    )
    chat = LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
        session_id=f'breakdown-{make_id()}',
        system_message=sys_msg,
    ).with_model('gemini', 'gemini-2.5-flash')
    try:
        reply = await chat.send_message(UserMessage(text=corpus))
    except Exception as e:
        raise HTTPException(500, f'Could not generate breakdown: {e}')
    now = now_iso()
    await contacts_col.update_one(
        {'id': contact_id},
        {'$set': {'breakdown_text': (reply or '').strip(), 'breakdown_updated_at': now, 'updated_at': now}},
    )
    return await get_contact(contact_id, user)


async def _collect_images(
    legacy_single: Optional[UploadFile],
    plural: List[UploadFile],
    limit: int = 50,
) -> tuple[List[str], List[dict]]:
    """Read & normalize an image list from a multipart request.

    Merges the legacy single-image field (``image``) with the new plural
    ``images[]`` field so old clients still work. Returns
    ``(images_b64_list, attachments_list)`` for the LLM helpers and the
    message store, in order.
    """
    files: List[UploadFile] = []
    if legacy_single is not None and getattr(legacy_single, 'filename', None):
        files.append(legacy_single)
    for f in (plural or []):
        if f and getattr(f, 'filename', None):
            files.append(f)
    if len(files) > limit:
        raise HTTPException(400, f'Max {limit} images at once')
    images_b64: List[str] = []
    attachments: List[dict] = []
    for f in files:
        raw = await f.read()
        if not raw:
            continue
        if len(raw) > 8 * 1024 * 1024:
            raise HTTPException(400, f'Image too large (max 8MB each): {f.filename}')
        raw, content_type = compress_image_bytes(raw, f.content_type or 'image/png')
        b64 = base64.b64encode(raw).decode('utf-8')
        data_uri = f'data:{content_type};base64,{b64}'
        images_b64.append(b64)
        attachments.append({'kind': 'image', 'data_uri': data_uri, 'name': f.filename})
    return images_b64, attachments





@api.post('/conversations/{conv_id}/analyze')
async def post_analyze(
    conv_id: str,
    text: str = Form(''),
    model: str = Form('gpt-5.1'),
    participants_json: str = Form(''),       # JSON-encoded list of {label,name,description}
    relationship: str = Form(''),
    user_role: str = Form(''),
    extra_context: str = Form(''),
    feelings: str = Form(''),    # the user's own account of how this made them feel
    heard: str = Form(''),       # the user's own account of what they heard/took away
    images: List[UploadFile] = File(default_factory=list),
    user=Depends(get_current_user),
):
    """Analyze a pasted conversation OR up to 50 screenshots of a thread.

    Multipart form so screenshots can ride along. Either ``text`` OR at least
    one image is required.
    """
    conv = await _user_owns_conv(user['id'], conv_id)

    text = text or ''
    if not text.strip() and not images:
        raise HTTPException(400, 'Add some text or attach screenshot(s) to analyze')
    if len(text) > 50000:
        raise HTTPException(400, 'Content too long (max ~50k characters)')
    if images and len(images) > 50:
        raise HTTPException(400, 'Max 50 screenshots at once')

    # Parse JSON participants if present
    participants_payload: Optional[List[dict]] = None
    if participants_json:
        try:
            parsed = json.loads(participants_json)
            if isinstance(parsed, list):
                participants_payload = [
                    {
                        'label': (p.get('label') or '').strip(),
                        'name': (p.get('name') or '').strip(),
                        'description': (p.get('description') or '').strip(),
                    }
                    for p in parsed if isinstance(p, dict)
                ]
                if not participants_payload:
                    participants_payload = None
        except Exception:
            raise HTTPException(400, 'Invalid participants_json')

    # Read images
    image_bytes: List[bytes] = []
    image_attachments: List[dict] = []
    if images:
        for img in images:
            if not img or not img.filename:
                continue
            raw = await img.read()
            if not raw:
                continue
            if len(raw) > 8 * 1024 * 1024:
                raise HTTPException(400, f'Image too large (max 8MB each): {img.filename}')
            raw, content_type = compress_image_bytes(raw, img.content_type or 'image/png')
            image_bytes.append(raw)
            b64 = base64.b64encode(raw).decode('utf-8')
            data_uri = f'data:{content_type};base64,{b64}'
            image_attachments.append({
                'kind': 'image',
                'name': img.filename,
                'data_uri': data_uri,
            })

    history = await _load_history(conv_id)

    # Build display block for the saved user message
    display_lines = []
    if participants_payload:
        for p in participants_payload:
            row = f"• {p.get('label') or '?'}"
            if p.get('name'):
                row += f" ({p['name']})"
            if p.get('description'):
                row += f" — {p['description']}"
            display_lines.append(row)
    if relationship:
        display_lines.append(f"Relationship: {relationship}")
    if user_role:
        display_lines.append(f"You are: {user_role}")
    if extra_context:
        display_lines.append(f"Context: {extra_context}")
    if feelings:
        display_lines.append(f"How it felt: {feelings}")
    if heard:
        display_lines.append(f"What you heard: {heard}")
    if image_attachments and not text.strip():
        display_lines.append(f"Attached {len(image_attachments)} screenshot(s) of the conversation")
    header = ('\n'.join(display_lines) + '\n\n---\n\n') if display_lines else ''
    saved_user_text = header + text

    user_msg = await _save_message(
        conv_id, 'user', saved_user_text,
        attachments=image_attachments,
        mode='analyze', model=model,
    )
    try:
        images_b64 = [base64.b64encode(b).decode('utf-8') for b in image_bytes] if image_bytes else None
        user_profile = await _load_user_profile(user['id'])
        reply = await analyze_conversation(
            conv_id, history, text, model_key=model,
            participants=participants_payload,
            relationship=relationship or None,
            user_role=user_role or None,
            extra_context=extra_context or None,
            feelings=feelings or None,
            heard=heard or None,
            images_b64=images_b64,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('analyze failed')
        raise HTTPException(500, f'Analyze error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='analyze')
    snippet = (text or '').strip().split('\n')[0][:60] or (f'{len(image_attachments)} screenshot' + ('s' if len(image_attachments) != 1 else ''))
    await _autotitle_if_needed(conv, f'Analyze: {snippet}' if snippet else 'Conversation analysis')
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


@api.post('/conversations/{conv_id}/analyze_followup')
async def post_analyze_followup(
    conv_id: str,
    text: str = Form(''),
    model: str = Form('gpt-5.1'),
    images: List[UploadFile] = File(default_factory=list),
    user=Depends(get_current_user),
):
    """Conversational follow-up turn in an existing Analyze conversation.

    The model auto-detects whether the user is asking a question, correcting
    something small, or supplying a new transcript — and reacts accordingly
    (see ANALYZE_FOLLOWUP_SYSTEM in llm_service.py).
    """
    await _user_owns_conv(user['id'], conv_id)
    if not (text and text.strip()) and not images:
        raise HTTPException(400, 'Type a question or attach screenshots')
    if images and len(images) > 50:
        raise HTTPException(400, 'Max 50 screenshots at once')

    image_bytes: List[bytes] = []
    image_attachments: List[dict] = []
    if images:
        for img in images:
            if not img or not img.filename:
                continue
            raw = await img.read()
            if not raw:
                continue
            if len(raw) > 8 * 1024 * 1024:
                raise HTTPException(400, f'Image too large (max 8MB each): {img.filename}')
            raw, content_type = compress_image_bytes(raw, img.content_type or 'image/png')
            image_bytes.append(raw)
            b64 = base64.b64encode(raw).decode('utf-8')
            data_uri = f'data:{content_type};base64,{b64}'
            image_attachments.append({'kind': 'image', 'name': img.filename, 'data_uri': data_uri})

    user_msg = await _save_message(
        conv_id, 'user', text or '(image only)',
        attachments=image_attachments,
        mode='analyze', model=model,
    )
    history = await _load_history(conv_id)
    try:
        images_b64 = [base64.b64encode(b).decode('utf-8') for b in image_bytes] if image_bytes else None
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_analyze_followup(
            conv_id, history, text or '',
            images_b64=images_b64,
            model_key=model,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('analyze followup failed')
        raise HTTPException(500, f'Analyze follow-up error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='analyze')
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


# -------- Audio transcription --------
@api.post('/transcribe')
async def post_transcribe(
    audio: UploadFile = File(...),
    language: str = Form('auto'),
    save_memo: str = Form('true'),
    user=Depends(get_current_user),
):
    """Transcribe an uploaded audio file via OpenAI's hosted whisper-1 API
    (Emergent-managed speech-to-text — no separate API key needed).

    Accepts mp3/m4a/wav/ogg/webm/flac up to 25MB.
    language: 'auto' (detect) or ISO 639-1 like 'en','es','fr','de','pt','it','hi','ja','zh','ar','ru','nl','tr','pl','sv','ko'.
    save_memo: 'false' skips the auto-backup — used for short live-dictation
    chunks (composer mic button) so the memo list isn't spammed with
    fragments; the full sentence already lands directly in the composer.
    """
    raw = await audio.read()
    if not raw:
        raise HTTPException(400, 'Empty audio file')
    if len(raw) > 25 * 1024 * 1024:
        raise HTTPException(400, 'Audio too large (max 25MB)')
    from stt_service import transcribe_audio
    name = audio.filename or 'audio.wav'
    suffix = '.' + name.rsplit('.', 1)[-1].lower() if '.' in name else '.wav'
    if suffix not in ('.wav', '.mp3', '.m4a', '.ogg', '.webm', '.flac', '.aac', '.mp4'):
        suffix = '.wav'
    result: dict = {}
    try:
        result = await transcribe_audio(raw, suffix=suffix, language=language)
    except Exception as e:
        logger.exception('transcribe failed')
        raise HTTPException(500, f'Transcription error: {e}')

    # Persist every transcript server-side the moment it's produced — this is
    # the safety net so a transcript is NEVER lost even if the composer UI
    # fails to insert it (dropped click, navigation, browser refresh, etc.).
    text = (result.get('text') or '').strip()
    if text and str(save_memo).lower() != 'false':
        try:
            await voice_memos_col.insert_one({
                'id': make_id(),
                'user_id': user['id'],
                'text': text,
                'language': result.get('language'),
                'duration': result.get('duration'),
                'created_at': now_iso(),
            })
        except Exception:
            logger.exception('voice memo autosave failed (non-fatal)')
    return result


@api.get('/voice-memos')
async def list_voice_memos(user=Depends(get_current_user)):
    """Saved voice-memo transcripts — the permanent backup of every dictation,
    so a lost/closed composer never means a lost transcript."""
    cur = voice_memos_col.find({'user_id': user['id']}, {'_id': 0, 'user_id': 0}) \
        .sort('created_at', -1).limit(200)
    return [m async for m in cur]


@api.delete('/voice-memos/{memo_id}')
async def delete_voice_memo(memo_id: str, user=Depends(get_current_user)):
    res = await voice_memos_col.delete_one({'id': memo_id, 'user_id': user['id']})
    if res.deleted_count == 0:
        raise HTTPException(404, 'Voice memo not found')
    return {'ok': True}


# -------- Export --------
@api.get('/conversations/{conv_id}/export.md')
async def export_markdown(conv_id: str, user=Depends(get_current_user)):
    from fastapi.responses import PlainTextResponse
    conv = await _user_owns_conv(user['id'], conv_id)
    cur = msgs_col.find({'conversation_id': conv_id}, {'_id': 0}).sort('created_at', 1)
    msgs = [m async for m in cur]
    lines = [f"# {conv.get('title') or 'Conversation'}", '']
    if conv.get('tags'):
        lines.append('Tags: ' + ', '.join(f'`{t}`' for t in conv['tags']))
        lines.append('')
    lines.append(f"_Exported {now_iso()}_")
    lines.append('')
    lines.append('---')
    lines.append('')
    for m in msgs:
        who = 'You' if m['role'] == 'user' else 'BrightMind'
        meta = []
        if m.get('mode'):
            meta.append(m['mode'])
        if m.get('model'):
            meta.append(m['model'])
        meta_str = f" _({', '.join(meta)})_" if meta else ''
        lines.append(f"## {who}{meta_str}")
        lines.append('')
        if m.get('text'):
            lines.append(m['text'])
            lines.append('')
        for att in (m.get('attachments') or []):
            if att.get('kind') == 'image':
                lines.append(f"![image]({att.get('name', 'image')})")
            elif att.get('kind') == 'pdf':
                lines.append(f"📎 PDF attachment: {att.get('name', 'document.pdf')}")
            lines.append('')
        lines.append('---')
        lines.append('')
    safe_title = (conv.get('title') or 'conversation').strip().replace('/', '-')[:60] or 'conversation'
    return PlainTextResponse(
        '\n'.join(lines),
        media_type='text/markdown; charset=utf-8',
        headers={'Content-Disposition': f'attachment; filename="{safe_title}.md"'},
    )


# -------- Journal (multimodal) --------
@api.post('/conversations/{conv_id}/journal')
async def post_journal(
    conv_id: str,
    text: str = Form(''),
    model: str = Form('gpt-5.1'),
    image: Optional[UploadFile] = File(None),                       # legacy single
    images: List[UploadFile] = File(default_factory=list),          # new plural (max 20)
    pdf: Optional[UploadFile] = File(None),
    user=Depends(get_current_user),
):
    conv = await _user_owns_conv(user['id'], conv_id)
    images_b64, image_attachments = await _collect_images(image, images, limit=50)
    pdf_bytes = None
    pdf_name = None
    if pdf is not None and pdf.filename:
        pdf_bytes = await pdf.read()
        if len(pdf_bytes) > 20 * 1024 * 1024:
            raise HTTPException(400, 'PDF too large (max 20MB)')
        pdf_name = pdf.filename
    if not text.strip() and not images_b64 and not pdf_bytes:
        raise HTTPException(400, 'Add some text, an image, or a document.')
    attachments = list(image_attachments)
    if pdf_bytes and pdf_name:
        attachments.append({'kind': 'pdf', 'name': pdf_name, 'size': len(pdf_bytes)})
    history = await _load_history(conv_id, limit=16)  # cost: lighter studio, shallow context is enough
    display_text = text
    if not display_text.strip():
        if images_b64:
            display_text = '(images)' if len(images_b64) > 1 else '(image)'
        elif pdf_name:
            display_text = f'({pdf_name})'
    user_msg = await _save_message(
        conv_id, 'user', display_text,
        attachments=attachments, mode='journal', model=model,
    )
    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_journal(
            conv_id, history, text,
            image_b64=None, images_b64=images_b64 or None,
            pdf_bytes=pdf_bytes, pdf_filename=pdf_name or 'document.pdf',
            model_key=model,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_journal failed')
        raise HTTPException(500, f'Journal error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='journal')
    seed = (text or (image_attachments[0]['name'] if image_attachments else pdf_name or 'Journal entry')).strip().split('\n')[0][:60]
    await _autotitle_if_needed(conv, f'Journal: {seed}')
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


# -------- Story / Novel writing --------
@api.post('/conversations/{conv_id}/story')
async def post_story(
    conv_id: str,
    text: str = Form(''),
    genre: str = Form('fiction'),  # 'fiction' | 'memoir' | 'article'
    model: str = Form('gpt-5.1'),
    scene_cast: str = Form(''),  # comma-separated character IDs limiting on-stage cast for this turn
    image: Optional[UploadFile] = File(None),
    images: List[UploadFile] = File(default_factory=list),
    user=Depends(get_current_user),
):
    conv = await _user_owns_conv(user['id'], conv_id)
    images_b64, image_attachments = await _collect_images(image, images, limit=50)
    if not text.strip() and not images_b64:
        raise HTTPException(400, 'Add some text or a reference image.')
    history = await _load_history(conv_id)
    scene_cast_ids = [s.strip() for s in (scene_cast or '').split(',') if s.strip()]
    user_msg = await _save_message(
        conv_id, 'user', text or ('(image references)' if len(image_attachments) > 1 else '(image reference)'),
        attachments=image_attachments, mode='story', model=model,
        extra={'scene_cast_ids': scene_cast_ids} if scene_cast_ids else None,
    )
    try:
        cast_block = await _build_cast_block(conv_id, scene_cast_ids=scene_cast_ids)
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_story(
            conv_id, history, text,
            genre=genre, image_b64=None, images_b64=images_b64 or None,
            model_key=model,
            cast_block=cast_block,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_story failed')
        raise HTTPException(500, f'Story error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='story')
    seed = (text or 'Untitled scene').strip().split('\n')[0][:60]
    await _autotitle_if_needed(conv, f'Story: {seed}')
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


# -------- Ad Generator --------
@api.post('/conversations/{conv_id}/ad')
async def post_ad(
    conv_id: str,
    text: str = Form(''),
    brand: str = Form(''),
    product: str = Form(''),
    audience: str = Form(''),
    format_hint: str = Form(''),
    tone: str = Form(''),
    model: str = Form('gpt-5.1'),
    image: Optional[UploadFile] = File(None),
    images: List[UploadFile] = File(default_factory=list),
    user=Depends(get_current_user),
):
    conv = await _user_owns_conv(user['id'], conv_id)
    images_b64, image_attachments = await _collect_images(image, images, limit=50)
    if not text.strip() and not brand and not product and not images_b64:
        raise HTTPException(400, 'Tell me a brand, a product, or what kind of ad you want.')
    history = await _load_history(conv_id, limit=10)  # cost: lighter studio, shallow context is enough
    user_msg = await _save_message(
        conv_id, 'user', text or '(creative brief)',
        attachments=image_attachments, mode='ad', model=model,
    )
    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_ad(
            conv_id, history, text,
            brand=brand or None, product=product or None,
            audience=audience or None, format_hint=format_hint or None,
            tone=tone or None,
            image_b64=None, images_b64=images_b64 or None,
            model_key=model,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_ad failed')
        raise HTTPException(500, f'Ad error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='ad')
    seed = (brand or product or text or 'Untitled ad').strip().split('\n')[0][:60]
    await _autotitle_if_needed(conv, f'Ad: {seed}')
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


# -------- Music Video Generator --------
@api.post('/conversations/{conv_id}/music_video')
async def post_music_video(
    conv_id: str,
    text: str = Form(''),
    song_title: str = Form(''),
    artist: str = Form(''),
    genre: str = Form(''),
    bpm: str = Form(''),
    lyrics: str = Form(''),
    mood: str = Form(''),
    model: str = Form('gpt-5.1'),
    image: Optional[UploadFile] = File(None),
    images: List[UploadFile] = File(default_factory=list),
    user=Depends(get_current_user),
):
    conv = await _user_owns_conv(user['id'], conv_id)
    images_b64, image_attachments = await _collect_images(image, images, limit=50)
    if not text.strip() and not song_title and not lyrics and not mood and not images_b64:
        raise HTTPException(400, 'Tell me about the song — title, vibe, lyrics, or a reference.')
    history = await _load_history(conv_id, limit=12)  # cost: lighter studio, shallow context is enough
    user_msg = await _save_message(
        conv_id, 'user', text or '(music video brief)',
        attachments=image_attachments, mode='music_video', model=model,
    )
    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_music_video(
            conv_id, history, text,
            song_title=song_title or None, artist=artist or None,
            genre=genre or None, bpm=bpm or None,
            lyrics=lyrics or None, mood=mood or None,
            image_b64=None, images_b64=images_b64 or None,
            model_key=model,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_music_video failed')
        raise HTTPException(500, f'Music video error: {e}')
    assistant_msg = await _save_message(conv_id, 'assistant', reply, model=model, mode='music_video')
    seed = (song_title or artist or text or 'Untitled MV').strip().split('\n')[0][:60]
    await _autotitle_if_needed(conv, f'MV: {seed}')
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(assistant_msg)}


# -------- Prompts library --------
@api.get('/prompts/{kind}')
async def get_prompt(kind: str, user=Depends(get_current_user)):
    """kind: 'journal' | 'fiction' | 'memoir' | 'article' | 'ad' | 'music_video' — returns one random curated prompt."""
    if kind not in ('journal', 'fiction', 'memoir', 'article', 'ad', 'music_video'):
        raise HTTPException(400, 'Unknown prompt kind')
    return {'kind': kind, 'prompt': random_prompt(kind)}


@api.get('/prompts/library/all')
async def get_prompt_library(user=Depends(get_current_user)):
    """Return the full curated prompt banks, grouped for the Prompt Library drawer."""
    from llm_service import (
        JOURNAL_PROMPTS, STORY_PROMPTS_FICTION, STORY_PROMPTS_MEMOIR, STORY_PROMPTS_ARTICLE,
        AD_PROMPTS, MV_PROMPTS,
    )
    return {
        'groups': [
            {'key': 'journal',     'mode': 'journal',     'label': 'Journal',        'icon': 'BookOpen',  'prompts': JOURNAL_PROMPTS},
            {'key': 'fiction',     'mode': 'story',       'label': 'Story · Fiction','icon': 'Feather',   'prompts': STORY_PROMPTS_FICTION},
            {'key': 'memoir',      'mode': 'story',       'label': 'Story · Memoir', 'icon': 'Feather',   'prompts': STORY_PROMPTS_MEMOIR},
            {'key': 'article',     'mode': 'story',       'label': 'Story · Article','icon': 'Newspaper', 'prompts': STORY_PROMPTS_ARTICLE},
            {'key': 'ad',          'mode': 'ad',          'label': 'Ad Generator',   'icon': 'Megaphone', 'prompts': AD_PROMPTS},
            {'key': 'music_video', 'mode': 'music_video', 'label': 'Music Video',    'icon': 'Film',      'prompts': MV_PROMPTS},
        ],
    }


# -------- Inline message edit + find-and-replace --------

class MessageEditReq(BaseModel):
    text: str

class ReplaceReq(BaseModel):
    find: str
    replace: str
    case_sensitive: bool = True


@api.patch('/messages/{message_id}')
async def edit_message(message_id: str, body: MessageEditReq, user=Depends(get_current_user)):
    """Edit the text of one of the user's own messages (user or assistant role)."""
    msg = await msgs_col.find_one({'id': message_id}, {'_id': 0})
    if not msg:
        raise HTTPException(404, 'Message not found')
    # Verify the user owns the parent conversation
    conv = await convs_col.find_one({'id': msg['conversation_id'], 'user_id': user['id']}, {'_id': 0})
    if not conv:
        raise HTTPException(404, 'Conversation not found')
    new_text = (body.text or '').strip()
    if not new_text:
        raise HTTPException(400, 'Text cannot be empty')
    await msgs_col.update_one(
        {'id': message_id},
        {'$set': {'text': new_text, 'edited_at': now_iso()}},
    )
    await convs_col.update_one({'id': msg['conversation_id']}, {'$set': {'updated_at': now_iso()}})
    updated = await msgs_col.find_one({'id': message_id}, {'_id': 0})
    return _serialize_msg(updated)


@api.post('/conversations/{conv_id}/replace')
async def replace_in_conversation(conv_id: str, body: ReplaceReq, user=Depends(get_current_user)):
    """Find-and-replace across every message in a conversation. Returns affected count."""
    await _user_owns_conv(user['id'], conv_id)
    find = body.find or ''
    if not find:
        raise HTTPException(400, 'Nothing to find')
    replace = body.replace or ''
    if find == replace:
        return {'updated': 0, 'find': find, 'replace': replace}

    # Iterate locally for safety (small N per conversation).
    cur = msgs_col.find({'conversation_id': conv_id}, {'_id': 0})
    updated_count = 0
    if body.case_sensitive:
        async for m in cur:
            text = m.get('text') or ''
            if find in text:
                new_text = text.replace(find, replace)
                await msgs_col.update_one(
                    {'id': m['id']},
                    {'$set': {'text': new_text, 'edited_at': now_iso()}},
                )
                updated_count += 1
    else:
        import re
        pattern = re.compile(re.escape(find), re.IGNORECASE)
        async for m in cur:
            text = m.get('text') or ''
            if pattern.search(text):
                new_text = pattern.sub(replace, text)
                await msgs_col.update_one(
                    {'id': m['id']},
                    {'$set': {'text': new_text, 'edited_at': now_iso()}},
                )
                updated_count += 1
    if updated_count:
        await convs_col.update_one({'id': conv_id}, {'$set': {'updated_at': now_iso()}})
    return {'updated': updated_count, 'find': find, 'replace': replace}


# -------- Cast: Characters & Relationships (Writing Studio) --------

class CharacterReq(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    role: Optional[str] = ''
    aliases: Optional[str] = ''
    physical: Optional[str] = ''
    personality: Optional[str] = ''
    voice: Optional[str] = ''
    backstory: Optional[str] = ''
    goals: Optional[str] = ''
    fears: Optional[str] = ''
    quirks: Optional[str] = ''
    notes: Optional[str] = ''


class RelationshipReq(BaseModel):
    character_a_id: str
    character_b_id: str
    nature: Optional[str] = ''
    dynamic: Optional[str] = ''
    why: Optional[str] = ''


def _ser_char(c: dict) -> dict:
    return {
        'id': c['id'], 'conversation_id': c['conversation_id'],
        'name': c.get('name', ''), 'role': c.get('role', ''), 'aliases': c.get('aliases', ''),
        'physical': c.get('physical', ''), 'personality': c.get('personality', ''),
        'voice': c.get('voice', ''), 'backstory': c.get('backstory', ''),
        'goals': c.get('goals', ''), 'fears': c.get('fears', ''),
        'quirks': c.get('quirks', ''), 'notes': c.get('notes', ''),
        'created_at': c.get('created_at'), 'updated_at': c.get('updated_at'),
    }


def _ser_rel(r: dict) -> dict:
    return {
        'id': r['id'], 'conversation_id': r['conversation_id'],
        'character_a_id': r['character_a_id'], 'character_b_id': r['character_b_id'],
        'nature': r.get('nature', ''), 'dynamic': r.get('dynamic', ''), 'why': r.get('why', ''),
        'created_at': r.get('created_at'), 'updated_at': r.get('updated_at'),
    }


@api.get('/conversations/{conv_id}/characters')
async def list_characters(conv_id: str, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    cur = characters_col.find({'conversation_id': conv_id}, {'_id': 0}).sort('created_at', 1)
    return [_ser_char(c) async for c in cur]


@api.post('/conversations/{conv_id}/characters')
async def create_character(conv_id: str, body: CharacterReq, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    now = now_iso()
    doc = {
        'id': str(uuid.uuid4()), 'conversation_id': conv_id, 'user_id': user['id'],
        **body.model_dump(), 'created_at': now, 'updated_at': now,
    }
    await characters_col.insert_one(dict(doc))
    return _ser_char(doc)


@api.patch('/characters/{character_id}')
async def update_character(character_id: str, body: CharacterReq, user=Depends(get_current_user)):
    existing = await characters_col.find_one({'id': character_id}, {'_id': 0})
    if not existing:
        raise HTTPException(404, 'Character not found')
    await _user_owns_conv(user['id'], existing['conversation_id'])
    update = {**body.model_dump(), 'updated_at': now_iso()}
    await characters_col.update_one({'id': character_id}, {'$set': update})
    return _ser_char({**existing, **update})


@api.delete('/characters/{character_id}')
async def delete_character(character_id: str, user=Depends(get_current_user)):
    existing = await characters_col.find_one({'id': character_id}, {'_id': 0})
    if not existing:
        return {'ok': True}
    await _user_owns_conv(user['id'], existing['conversation_id'])
    await characters_col.delete_one({'id': character_id})
    await relationships_col.delete_many({
        'conversation_id': existing['conversation_id'],
        '$or': [{'character_a_id': character_id}, {'character_b_id': character_id}],
    })
    return {'ok': True}


@api.get('/conversations/{conv_id}/relationships')
async def list_relationships(conv_id: str, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    cur = relationships_col.find({'conversation_id': conv_id}, {'_id': 0}).sort('created_at', 1)
    return [_ser_rel(r) async for r in cur]


@api.post('/conversations/{conv_id}/relationships')
async def create_relationship(conv_id: str, body: RelationshipReq, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    if body.character_a_id == body.character_b_id:
        raise HTTPException(400, 'A relationship needs two different characters')
    count = await characters_col.count_documents({
        'conversation_id': conv_id,
        'id': {'$in': [body.character_a_id, body.character_b_id]},
    })
    if count != 2:
        raise HTTPException(400, 'Both characters must exist in this conversation')
    now = now_iso()
    doc = {
        'id': str(uuid.uuid4()), 'conversation_id': conv_id, 'user_id': user['id'],
        **body.model_dump(), 'created_at': now, 'updated_at': now,
    }
    await relationships_col.insert_one(dict(doc))
    return _ser_rel(doc)


@api.patch('/relationships/{rel_id}')
async def update_relationship(rel_id: str, body: RelationshipReq, user=Depends(get_current_user)):
    existing = await relationships_col.find_one({'id': rel_id}, {'_id': 0})
    if not existing:
        raise HTTPException(404, 'Relationship not found')
    await _user_owns_conv(user['id'], existing['conversation_id'])
    update = {**body.model_dump(), 'updated_at': now_iso()}
    await relationships_col.update_one({'id': rel_id}, {'$set': update})
    return _ser_rel({**existing, **update})


@api.delete('/relationships/{rel_id}')
async def delete_relationship(rel_id: str, user=Depends(get_current_user)):
    existing = await relationships_col.find_one({'id': rel_id}, {'_id': 0})
    if not existing:
        return {'ok': True}
    await _user_owns_conv(user['id'], existing['conversation_id'])
    await relationships_col.delete_one({'id': rel_id})
    return {'ok': True}


@api.post('/conversations/{conv_id}/extract_cast')
async def extract_cast_from_draft(conv_id: str, user=Depends(get_current_user)):
    """Read the existing conversation transcript and have the LLM infer a staged
    cast (characters + relationships). Returns suggestions WITHOUT saving them so
    the user can review/edit/accept on the frontend.
    """
    await _user_owns_conv(user['id'], conv_id)
    msgs = await _load_history(conv_id)
    if not msgs:
        raise HTTPException(400, 'No messages to extract from yet.')
    # Build a compact transcript (cap text to keep request size reasonable)
    transcript_parts = []
    total = 0
    for m in msgs:
        text = (m.get('text') or m.get('content') or '').strip()
        if not text:
            continue
        role = m.get('role') or 'assistant'
        block = f'[{role.upper()}]\n{text}'
        if total + len(block) > 18000:
            transcript_parts.append('\n\n...[truncated]')
            break
        transcript_parts.append(block)
        total += len(block)
    transcript = '\n\n'.join(transcript_parts)

    sys_msg = (
        "You are a character analyst for a novel-writing tool. Read the "
        "conversation transcript (the user's draft + the assistant's prose) "
        "and extract every distinct character that appears or is referenced.\n\n"
        "Return ONLY a JSON object of the form:\n"
        '{\n  "characters": [\n    {\n'
        '      "name": "<string>",\n'
        '      "role": "<Protagonist|Antagonist|Deuteragonist|Foil|Mentor|Love interest|Family|Ally|Comic relief|Background|Narrator|Other>",\n'
        '      "aliases": "<string, comma separated, may be empty>",\n'
        '      "physical": "<string, what we know about appearance; empty if none>",\n'
        '      "personality": "<string>",\n'
        '      "voice": "<string, how they speak/diction>",\n'
        '      "backstory": "<string>",\n'
        '      "goals": "<string>",\n'
        '      "fears": "<string>",\n'
        '      "quirks": "<string>",\n'
        '      "notes": "<string>"\n'
        "    }\n  ],\n  \"relationships\": [\n    {\n"
        '      "character_a": "<name>",\n'
        '      "character_b": "<name>",\n'
        '      "nature": "<short label e.g. estranged siblings>",\n'
        '      "dynamic": "<string>",\n'
        '      "why": "<string history>"\n'
        "    }\n  ]\n}\n\n"
        "Rules:\n"
        "- Only include characters with clear identity (name or a consistent reference like 'the cousin').\n"
        "- Leave fields empty if the draft doesn't specify them. Do NOT invent details.\n"
        "- Use only characters you extracted in the relationships array (match by name).\n"
        "- Return STRICT JSON. No prose before or after. No markdown fence.\n"
    )

    chat = LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
        session_id=f'extract-{conv_id}',
        system_message=sys_msg,
    ).with_model('gemini', 'gemini-2.5-flash')
    try:
        reply = await chat.send_message(UserMessage(text=transcript))
    except Exception as e:
        logger.exception('extract_cast failed')
        raise HTTPException(500, f'Extraction error: {e}')

    # Parse JSON tolerantly
    import json as _json
    raw = (reply or '').strip()
    if raw.startswith('```'):
        raw = raw.strip('`')
        if raw.lower().startswith('json'):
            raw = raw[4:].lstrip()
    try:
        data = _json.loads(raw)
    except Exception:
        # Try to find a JSON object in the text
        start = raw.find('{')
        end = raw.rfind('}')
        if start >= 0 and end > start:
            try:
                data = _json.loads(raw[start:end + 1])
            except Exception:
                raise HTTPException(500, 'Could not parse extraction output')
        else:
            raise HTTPException(500, 'Could not parse extraction output')

    characters = data.get('characters') or []
    relationships = data.get('relationships') or []
    # De-duplicate vs. existing characters (by case-insensitive name)
    existing = [c async for c in characters_col.find(
        {'conversation_id': conv_id}, {'_id': 0, 'name': 1}
    )]
    existing_names = {(c.get('name') or '').lower() for c in existing}
    for ch in characters:
        ch['already_exists'] = (ch.get('name') or '').lower() in existing_names
    return {
        'characters': characters,
        'relationships': relationships,
        'transcript_chars': total,
    }


def _name_appearances(text: str, names: List[str]) -> List[str]:
    """Return the subset of ``names`` that appear in ``text`` as a whole word."""
    import re as _re
    if not text or not names:
        return []
    hits = []
    low = text.lower()
    for n in names:
        if not n:
            continue
        n_low = n.lower()
        # Whole-word match with regex; fallback to substring if pattern fails.
        try:
            if _re.search(r'\b' + _re.escape(n_low) + r'\b', low):
                hits.append(n)
        except Exception:
            if n_low in low:
                hits.append(n)
    return hits


@api.get('/conversations/{conv_id}/timeline')
async def get_conversation_timeline(conv_id: str, user=Depends(get_current_user)):
    """Return a scene-by-scene continuity view of the conversation.

    Each "scene" is one assistant (AI) message — those are the actual prose
    beats. For every scene we return character appearances (matched against
    each character's name + aliases) and word count. We also return an
    aggregated per-character summary (total appearances, first/last scene).
    """
    await _user_owns_conv(user['id'], conv_id)
    chars = [c async for c in characters_col.find(
        {'conversation_id': conv_id}, {'_id': 0}
    ).sort('created_at', 1)]
    # Map "matchable name" -> canonical character id+name.
    name_map: List[Tuple[str, str, str]] = []  # (search_term, char_id, char_name)
    for c in chars:
        canonical = c.get('name') or ''
        if canonical:
            name_map.append((canonical, c['id'], canonical))
        aliases = (c.get('aliases') or '').split(',')
        for a in aliases:
            a = a.strip()
            if a:
                name_map.append((a, c['id'], canonical))
    search_terms = [t[0] for t in name_map]
    term_to_char = {t[0].lower(): (t[1], t[2]) for t in name_map}

    msgs = [m async for m in msgs_col.find(
        {'conversation_id': conv_id}, {'_id': 0}
    ).sort('created_at', 1)]
    scenes = []
    scene_idx = 0
    per_char = {c['id']: {
        'id': c['id'], 'name': c.get('name', ''), 'role': c.get('role', ''),
        'appearances': 0, 'first_scene': None, 'last_scene': None, 'scene_ids': [],
    } for c in chars}
    for m in msgs:
        if m.get('role') != 'assistant':
            continue
        scene_idx += 1
        text = m.get('text') or ''
        word_count = len(text.split())
        hit_terms = _name_appearances(text, search_terms)
        # Resolve to unique characters
        char_ids_hit = []
        for term in hit_terms:
            cid, cname = term_to_char.get(term.lower(), (None, None))
            if cid and cid not in char_ids_hit:
                char_ids_hit.append(cid)
                rec = per_char[cid]
                rec['appearances'] += 1
                rec['scene_ids'].append(m['id'])
                if rec['first_scene'] is None:
                    rec['first_scene'] = scene_idx
                rec['last_scene'] = scene_idx
        # Pull preceding user message (the prompt that produced this scene)
        # for a snippet of "what the user asked".
        prompt_snippet = ''
        try:
            idx = msgs.index(m)
            for prev in reversed(msgs[:idx]):
                if prev.get('role') == 'user':
                    prompt_snippet = (prev.get('text') or '').strip().split('\n')[0][:160]
                    break
        except Exception:
            pass
        scenes.append({
            'scene_id': m['id'],
            'scene_number': scene_idx,
            'created_at': m.get('created_at'),
            'word_count': word_count,
            'snippet': (text.strip().split('\n')[0][:200]) if text else '',
            'prompt_snippet': prompt_snippet,
            'character_ids': char_ids_hit,
            'character_names': [term_to_char[t.lower()][1] for t in hit_terms if t.lower() in term_to_char],
        })
    # Dedup character_names in each scene (preserve order)
    for s in scenes:
        seen = set()
        unique_names = []
        for n in s['character_names']:
            if n not in seen:
                seen.add(n)
                unique_names.append(n)
        s['character_names'] = unique_names
    return {
        'scenes': scenes,
        'characters': list(per_char.values()),
        'total_scenes': scene_idx,
    }


async def _build_cast_block(conv_id: str, scene_cast_ids: Optional[List[str]] = None) -> str:
    """Build a structured CAST & RELATIONSHIPS context block injected into chat_story.

    If ``scene_cast_ids`` is a non-empty list of character IDs, an extra
    "## SCENE SCOPE" section is appended instructing the model to only feature
    those characters on stage for this turn.
    """
    chars = [c async for c in characters_col.find(
        {'conversation_id': conv_id}, {'_id': 0}
    ).sort('created_at', 1)]
    if not chars:
        return ''
    rels = [r async for r in relationships_col.find(
        {'conversation_id': conv_id}, {'_id': 0}
    ).sort('created_at', 1)]
    by_id = {c['id']: c for c in chars}

    def line(label, value):
        v = (value or '').strip()
        return f'  - {label}: {v}' if v else ''

    out = ['\n\n---\n\n## CAST & RELATIONSHIPS (user-defined \u2014 honor faithfully)\n', '### Characters']
    for c in chars:
        out.append(f"- **{c.get('name', '?')}**" + (f" ({c.get('role')})" if c.get('role') else ''))
        for label, key in [
            ('Aliases', 'aliases'), ('Physical', 'physical'), ('Personality', 'personality'),
            ('Voice', 'voice'), ('Backstory', 'backstory'), ('Goals', 'goals'),
            ('Fears', 'fears'), ('Quirks', 'quirks'), ('Notes', 'notes'),
        ]:
            ln = line(label, c.get(key))
            if ln:
                out.append(ln)
    if rels:
        out.append('\n### Relationships')
        for r in rels:
            a = by_id.get(r['character_a_id'], {}).get('name', '?')
            b = by_id.get(r['character_b_id'], {}).get('name', '?')
            out.append(f"- **{a} \u2194 {b}**" + (f" ({r.get('nature')})" if r.get('nature') else ''))
            for label, key in [('Dynamic', 'dynamic'), ('Why', 'why')]:
                ln = line(label, r.get(key))
                if ln:
                    out.append(ln)
    out.append(
        '\n### Continuity rules\n'
        '- Write each character\u2019s dialogue and action consistent with their voice, '
        'personality, fears, and goals above. Use established relationships in scenes.\n'
        '- If the USER\u2019S draft shows a character acting against their established '
        'traits, gently flag it INSIDE a short callout block at the end of your response:\n\n'
        '  > **Continuity note:** That feels out of character for **<Name>** \u2014 '
        'they usually <trait>. Want to keep it, soften it, or rewrite?\n\n'
        '- Only include this callout when you actually spot a meaningful deviation; '
        'never invent one. Place it BEFORE the bm-suggestions block.'
    )
    # ---- Scene scope (Phase 11) ----
    if scene_cast_ids:
        scope_names = [by_id[cid]['name'] for cid in scene_cast_ids if cid in by_id]
        if scope_names:
            others = [c['name'] for c in chars if c['id'] not in scene_cast_ids]
            out.append('\n### SCENE SCOPE (this turn only)')
            out.append(
                '- Only feature **'
                + ', '.join(scope_names)
                + '** on stage for this scene. Their POV, dialogue, and physical presence drive the scene.'
            )
            if others:
                out.append(
                    '- Off-stage this turn: '
                    + ', '.join(others)
                    + '. They may be mentioned or referenced in dialogue, but do not bring them into the room, give them dialogue, or shift POV to them.'
                )
            out.append(
                '- If a hard plot reason requires breaking this scope (e.g. user explicitly invites them), break it but flag it gently with a Continuity note.'
            )
    return '\n'.join(filter(None, out))


# -------- Sharing (public read-only) --------
@api.post('/conversations/{conv_id}/share')
async def create_share(conv_id: str, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    token = make_id().replace('-', '')[:24]
    await convs_col.update_one(
        {'id': conv_id, 'user_id': user['id']},
        {'$set': {'share_token': token, 'shared_at': now_iso()}},
    )
    return {'share_token': token}


@api.delete('/conversations/{conv_id}/share')
async def revoke_share(conv_id: str, user=Depends(get_current_user)):
    await _user_owns_conv(user['id'], conv_id)
    await convs_col.update_one(
        {'id': conv_id, 'user_id': user['id']},
        {'$unset': {'share_token': '', 'shared_at': ''}},
    )
    return {'ok': True}


@api.get('/shared/{share_token}')
async def get_shared(share_token: str):
    """Public read-only endpoint — no auth required."""
    conv = await convs_col.find_one({'share_token': share_token}, {'_id': 0, 'user_id': 0, 'share_token': 0})
    if not conv:
        raise HTTPException(404, 'Shared conversation not found')
    cur = msgs_col.find({'conversation_id': conv['id']}, {'_id': 0}).sort('created_at', 1).limit(2000)
    msgs = [_serialize_msg(m) async for m in cur]
    # Look up author display name (just first letter / first name)
    user_doc = None
    # Try by user_id implied via private lookup — but we already stripped it. We need to do another query separately.
    # Re-find with user_id for display purposes (still public-safe info)
    raw = await convs_col.find_one({'share_token': share_token}, {'_id': 0, 'user_id': 1})
    if raw and raw.get('user_id'):
        u = await users_col.find_one({'id': raw['user_id']}, {'_id': 0, 'name': 1})
        if u:
            user_doc = {'name': u.get('name') or 'Anonymous'}
    return {'conversation': conv, 'messages': msgs, 'author': user_doc}


# -------- Analyze templates --------
@api.get('/analyze-templates')
async def list_templates(user=Depends(get_current_user)):
    cur = templates_col.find({'user_id': user['id']}, {'_id': 0, 'user_id': 0}).sort('updated_at', -1).limit(200)
    return [t async for t in cur]


@api.post('/analyze-templates')
async def create_template(body: TemplateBody, user=Depends(get_current_user)):
    tpl = {
        'id': make_id(),
        'user_id': user['id'],
        'name': body.name[:80],
        'participants': [p.dict() for p in (body.participants or [])],
        'relationship_key': body.relationship_key,
        'relationship_detail': body.relationship_detail,
        'relationship': body.relationship,
        'user_role': body.user_role,
        'extra_context': body.extra_context,
        'created_at': now_iso(),
        'updated_at': now_iso(),
    }
    await templates_col.insert_one(dict(tpl))
    tpl.pop('user_id', None)
    return tpl


@api.delete('/analyze-templates/{tpl_id}')
async def delete_template(tpl_id: str, user=Depends(get_current_user)):
    res = await templates_col.delete_one({'id': tpl_id, 'user_id': user['id']})
    if res.deleted_count == 0:
        raise HTTPException(404, 'Template not found')
    return {'ok': True}


# -------- Analysis-only export (markdown) --------
@api.get('/conversations/{conv_id}/analysis.md')
async def export_analysis(conv_id: str, user=Depends(get_current_user)):
    from fastapi.responses import PlainTextResponse
    conv = await _user_owns_conv(user['id'], conv_id)
    cur = msgs_col.find({'conversation_id': conv_id, 'mode': 'analyze'}, {'_id': 0}).sort('created_at', 1)
    msgs = [m async for m in cur]
    if not msgs:
        raise HTTPException(404, 'No analysis content in this conversation')
    lines = [f"# {conv.get('title') or 'Analysis'}", '', f"_Exported {now_iso()}_", '', '---', '']
    for m in msgs:
        if m['role'] == 'assistant' and m.get('text'):
            lines.append(m['text'])
            lines.append('')
            lines.append('---')
            lines.append('')
    safe_title = (conv.get('title') or 'analysis').strip().replace('/', '-')[:60] or 'analysis'
    return PlainTextResponse(
        '\n'.join(lines),
        media_type='text/markdown; charset=utf-8',
        headers={'Content-Disposition': f'attachment; filename="{safe_title}-analysis.md"'},
    )


# -------- Admin --------
async def _get_settings_doc() -> dict:
    doc = await settings_col.find_one({'id': SETTINGS_DOC_ID}, {'_id': 0})
    if not doc:
        doc = {'id': SETTINGS_DOC_ID, **default_settings_doc()}
        await settings_col.insert_one(dict(doc))
    # Strip Mongo internals + ensure all default keys exist (forward-compat)
    base = default_settings_doc()
    # Deep-merge features so newly added flags backfill onto previously-saved docs.
    base_features = dict(base.get('features') or {})
    stored_features = dict((doc.get('features') or {}))
    base_features.update(stored_features)
    base.update({k: v for k, v in doc.items() if k != 'id'})
    base['features'] = base_features
    return base


@api.get('/settings')
async def get_public_settings():
    """Public read of global app settings.

    Returns only non-sensitive fields safe to expose to anonymous clients.
    """
    s = await _get_settings_doc()
    return {
        'app_name': s.get('app_name'),
        'tagline': s.get('tagline'),
        'default_mode': s.get('default_mode'),
        'features': s.get('features'),
        'accent_overrides': s.get('accent_overrides') or {},
        'admin_notice': s.get('admin_notice') or '',
        'frozen_studios': s.get('frozen_studios') or {},
    }


@api.post('/admin/login', response_model=AdminLoginResp)
async def admin_login(req: AdminLoginReq, response: Response):
    token = await authenticate_admin(req, db)
    set_admin_cookie(response, token)
    return AdminLoginResp(token=token)


@api.post('/admin/change-password')
async def admin_change_password(body: AdminChangePasswordReq, admin=Depends(require_admin)):
    """Self-service password (and optional username) change for the hidden
    Admin Cockpit login — replaces having to hand-edit ADMIN_PASSWORD_HASH
    in .env and restart the backend."""
    await change_admin_password(db, admin['username'], body)
    return {'ok': True}


@api.post('/admin/logout')
async def admin_logout(response: Response):
    """Clear the admin cookie."""
    clear_admin_cookie(response)
    return {'ok': True}


@api.get('/admin/me')
async def admin_me(admin=Depends(require_admin)):
    return {'username': admin['username'], 'kind': 'admin'}


@api.get('/admin/settings')
async def admin_get_settings(admin=Depends(require_admin)):
    return await _get_settings_doc()


@api.put('/admin/settings')
async def admin_put_settings(payload: AppSettings, admin=Depends(require_admin)):
    data = payload.model_dump()
    data['updated_at'] = now_iso()
    data['updated_by'] = admin['username']
    await settings_col.update_one(
        {'id': SETTINGS_DOC_ID},
        {'$set': {**data, 'id': SETTINGS_DOC_ID}},
        upsert=True,
    )
    return await _get_settings_doc()


# -------- Tarot Studio --------

def _public_card(c: dict) -> dict:
    """Frontend-friendly card payload."""
    return {
        'id': c['id'],
        'name': c['name'],
        'arcana': c['arcana'],
        'suit': c.get('suit'),
        'number': c.get('number'),
        'image_url': c['image_url'],
        'upright': c.get('upright', []),
        'reversed': c.get('reversed', []),
        'themes': c.get('themes'),
        'thoth_note': c.get('thoth_note'),
        'marseille_note': c.get('marseille_note'),
    }


@api.get('/tarot/learn')
async def tarot_learn():
    """Public curriculum payload — suits, all 78 cards, spreads, how-to-read.

    Intentionally unauthenticated so the Learn tab works for browsing.
    """
    return {
        'suits': TAROT_SUITS,
        'majors': [_public_card({**c, 'arcana': 'major', 'image_url': c.get('image_url') or ''})
                   for c in TAROT_ALL_CARDS if c['arcana'] == 'major'],
        'minors': [_public_card(c) for c in TAROT_ALL_CARDS if c['arcana'] == 'minor'],
        'spreads': TAROT_SPREADS,
        'how_to_read': TAROT_HOW_TO_READ,
        'voices': [
            {'id': k, 'label': v['label']} for k, v in TAROT_VOICES.items()
        ],
    }


class TarotDrawBody(BaseModel):
    spread_id: str
    allow_reversed: bool = True


@api.post('/tarot/draw')
async def tarot_draw(body: TarotDrawBody, user=Depends(get_current_user)):
    """Server-side randomized draw. Auth-required so we can attribute reads."""
    reading: dict = {}
    try:
        reading = tarot_draw_spread(body.spread_id, allow_reversed=body.allow_reversed)
    except ValueError as e:
        raise HTTPException(400, str(e))
    return reading


class TarotCustomPositionEntry(BaseModel):
    name: str
    meaning: str = ''
    # Optional manual card selection — if set, the server will use this exact
    # card for this position instead of drawing randomly. Users can also lock
    # orientation via `reversed`.
    card_id: Optional[str] = None
    card_name: Optional[str] = None
    reversed: Optional[bool] = None


class TarotDrawCustomBody(BaseModel):
    count: int
    positions: List[TarotCustomPositionEntry]
    allow_reversed: bool = True


@api.post('/tarot/draw_custom')
async def tarot_draw_custom_endpoint(body: TarotDrawCustomBody, user=Depends(get_current_user)):
    """User-defined spread: caller passes N + N position labels/meanings; the
    server draws N unique cards and returns the same shape as /tarot/draw."""
    try:
        reading = tarot_draw_custom(
            body.count,
            [p.model_dump() for p in body.positions],
            allow_reversed=body.allow_reversed,
        )
    except ValueError as e:
        raise HTTPException(400, str(e))
    return reading


class TarotManualCardEntry(BaseModel):
    name: Optional[str] = None
    id: Optional[str] = None
    reversed: bool = False


class TarotReadBody(BaseModel):
    spread_id: Optional[str] = None
    cards: Optional[List[TarotManualCardEntry]] = None  # for interpret-my-pull
    drawn: Optional[List[dict]] = None                  # cards previously drawn via /tarot/draw
    question: str = ''
    voice: str = 'mystical'
    model: str = 'gpt-5.1'
    follow_up: bool = False  # plain follow-up turn (no spread / no new cards)


@api.post('/conversations/{conv_id}/tarot')
async def post_tarot(conv_id: str, body: TarotReadBody, user=Depends(get_current_user)):
    """Read a spread for a conversation. Saves the user prompt + AI reading as
    messages so follow-ups continue naturally in /c/:convId."""
    await _user_owns_conv(user['id'], conv_id)

    # ── Follow-up turn (no new spread) ────────────────────────────────────
    if body.follow_up or (not body.spread_id and not body.cards and not body.drawn):
        user_text = (body.question or '').strip() or '(continue the reading)'
        user_msg = await _save_message(
            conv_id, 'user', user_text,
            mode='tarot', model=body.model,
            extra={'tarot_voice': body.voice},
        )
        history = await _load_history(conv_id, limit=10)  # cost: short self-contained tarot spreads
        try:
            user_profile = await _load_user_profile(user['id'])
            reply = await chat_tarot(
                conv_id, history, user_text,
                reading=None, question=body.question,
                voice=body.voice, model_key=body.model,
                user_profile=user_profile,
            )
        except Exception as e:
            logger.exception('chat_tarot follow-up failed: %s', e)
            raise HTTPException(500, 'Reading failed. Try again.')
        asst = await _save_message(
            conv_id, 'assistant', reply,
            mode='tarot', model=body.model,
            extra={'tarot_voice': body.voice},
        )
        await convs_col.update_one(
            {'id': conv_id},
            {'$set': {'mode': 'tarot', 'updated_at': now_iso()}},
        )
        return {
            'user': _serialize_msg(user_msg),
            'assistant': _serialize_msg(asst),
        }

    # Resolve the spread + cards
    reading: dict = {}
    if body.cards:
        try:
            reading = tarot_resolve_manual(
                body.spread_id,
                [c.dict() for c in body.cards],
            )
        except ValueError as e:
            raise HTTPException(400, str(e))
    elif body.drawn:
        # Re-use a server draw the client already received.
        # For custom spreads (`spread_id == 'custom'`), synthesise the spread
        # dict from the position metadata embedded on each drawn card so the
        # LLM prompt renderer gets the same shape as a preset spread.
        if body.spread_id == 'custom':
            synth_positions = [
                {
                    'index':   i + 1,
                    'name':    c.get('position_name') or f'Position {i + 1}',
                    'meaning': c.get('position_meaning') or (c.get('position_name') or ''),
                }
                for i, c in enumerate(body.drawn)
            ]
            spread = {
                'id': 'custom',
                'name': 'Custom Spread',
                'count': len(body.drawn),
                'history': 'User-defined layout.',
                'best_for': "Bespoke questions that don't fit a classic spread.",
                'positions': synth_positions,
            }
        else:
            spread = next((s for s in TAROT_SPREADS if s['id'] == body.spread_id), None)
            if not spread:
                raise HTTPException(400, f'Unknown spread {body.spread_id}')
            if len(body.drawn) != spread['count']:
                raise HTTPException(
                    400,
                    f'Spread {body.spread_id} expects {spread["count"]} cards, '
                    f'got {len(body.drawn)}'
                )
        reading = {'spread': spread, 'cards': body.drawn}
    else:
        # No cards provided → draw now
        try:
            reading = tarot_draw_spread(body.spread_id)
        except ValueError as e:
            raise HTTPException(400, str(e))

    voice = body.voice if body.voice in TAROT_VOICES else 'mystical'

    # Persist the user turn (with the actual cards as attachments for replay)
    user_text = (body.question or '').strip() or '(no question — read intuitively)'
    user_msg = await _save_message(
        conv_id, 'user', user_text,
        mode='tarot', model=body.model,
        extra={
            'tarot_spread_id': body.spread_id,
            'tarot_cards': reading['cards'],
            'tarot_voice': voice,
        },
    )
    history = await _load_history(conv_id, limit=10)  # cost: lighter studio, shallow context is enough
    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_tarot(
            conv_id, history, user_text,
            reading=reading, question=body.question,
            voice=voice, model_key=body.model,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_tarot failed: %s', e)
        raise HTTPException(500, 'Reading failed. Try again.')
    asst = await _save_message(
        conv_id, 'assistant', reply,
        mode='tarot', model=body.model,
        extra={
            'tarot_spread_id': body.spread_id,
            'tarot_cards': reading['cards'],
            'tarot_voice': voice,
        },
    )
    await convs_col.update_one(
        {'id': conv_id},
        {'$set': {'mode': 'tarot', 'updated_at': now_iso()}},
    )
    return {
        'user': _serialize_msg(user_msg),
        'assistant': _serialize_msg(asst),
        'spread': reading['spread'],
        'cards': reading['cards'],
    }


# -------- Songwriting Studio (Poetry + Lyrics) --------

@api.get('/songwriting/options')
async def songwriting_get_options():
    """Public registry of genres, eras, moods, poetry forms, lyrics structures,
    and transformations. Unauthenticated so the studio's setup page can load
    fast.
    """
    return songwriting_options()


class SongwritingBody(BaseModel):
    kind: str = 'lyrics'                       # 'poetry' | 'lyrics'
    text: str = ''                             # user direction / draft / prompt
    form_id: Optional[str] = None              # for poetry
    structure_id: Optional[str] = None         # for lyrics
    genre_id: Optional[str] = None             # for lyrics
    era_id: Optional[str] = None
    mood_id: Optional[str] = None
    transformation_id: Optional[str] = None    # legacy single (backward compat)
    transformation_ids: Optional[List[str]] = None  # preferred: multi-select
    reference_lyrics: Optional[str] = None
    model: str = 'gpt-5.1'


@api.post('/conversations/{conv_id}/songwriting')
async def post_songwriting(conv_id: str, body: SongwritingBody,
                            user=Depends(get_current_user)):
    """Songwriting turn (poetry or lyrics). Used both for the initial write
    and for every follow-up refinement. The conversation history carries
    context so the model knows what to refine.
    """
    conv = await _user_owns_conv(user['id'], conv_id)
    if body.kind not in ('poetry', 'lyrics'):
        raise HTTPException(400, 'kind must be poetry or lyrics')

    history = await _load_history(conv_id, limit=20)  # cost: lighter studio, shallow context is enough

    # Save user turn — include a display summary of the params so the user
    # can see what they asked for when they scroll back through history.
    summary_bits: List[str] = []
    if body.kind == 'poetry' and body.form_id:
        summary_bits.append(f"Form: {body.form_id}")
    if body.kind == 'lyrics':
        if body.structure_id:
            summary_bits.append(f"Structure: {body.structure_id}")
        if body.genre_id:
            summary_bits.append(f"Genre: {body.genre_id}")
    if body.era_id:
        summary_bits.append(f"Era: {body.era_id}")
    if body.mood_id:
        summary_bits.append(f"Mood: {body.mood_id}")
    # Merge legacy single + new list for backward compat.
    tx_ids: List[str] = []
    if body.transformation_ids:
        tx_ids.extend([t for t in body.transformation_ids if t])
    if body.transformation_id and body.transformation_id not in tx_ids:
        tx_ids.append(body.transformation_id)
    if tx_ids:
        summary_bits.append('Transforms: ' + ', '.join(tx_ids))
    if body.reference_lyrics:
        summary_bits.append("Reference song attached")
    header = ('• ' + '\n• '.join(summary_bits) + '\n\n---\n\n') if summary_bits else ''
    displayed = header + (body.text or '').strip()

    user_msg = await _save_message(
        conv_id, 'user', displayed or '(refine using the parameters above)',
        mode='songwriting', model=body.model,
        extra={
            'songwriting_kind': body.kind,
            'songwriting_params': {
                'form_id': body.form_id,
                'structure_id': body.structure_id,
                'genre_id': body.genre_id,
                'era_id': body.era_id,
                'mood_id': body.mood_id,
                'transformation_id': tx_ids[0] if tx_ids else None,
                'transformation_ids': tx_ids or None,
                'has_reference': bool(body.reference_lyrics),
            },
        },
    )

    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_songwriting(
            conv_id, history, body.text,
            kind=body.kind,
            form_id=body.form_id,
            structure_id=body.structure_id,
            genre_id=body.genre_id,
            era_id=body.era_id,
            mood_id=body.mood_id,
            transformation_id=None,
            transformation_ids=tx_ids or None,
            reference_lyrics=body.reference_lyrics,
            model_key=body.model,
            user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('chat_songwriting failed')
        raise HTTPException(500, f'Songwriting error: {e}')

    asst = await _save_message(
        conv_id, 'assistant', reply,
        mode='songwriting', model=body.model,
        extra={'songwriting_kind': body.kind},
    )
    await convs_col.update_one(
        {'id': conv_id},
        {'$set': {'mode': 'songwriting', 'updated_at': now_iso()}},
    )
    # Auto-title from first turn if needed
    title_snippet = (body.text or '').strip().split('\n')[0][:50]
    label = 'Poem' if body.kind == 'poetry' else 'Song'
    await _autotitle_if_needed(conv, f'{label}: {title_snippet}' if title_snippet else label)
    return {'user': _serialize_msg(user_msg), 'assistant': _serialize_msg(asst)}


# -------- Astrology + Spirit Quiz (Phase 15) --------

@api.get('/astro/quiz')
async def astro_quiz_get():
    """Public — returns the quiz questions for frontend rendering."""
    return {
        'questions': [{'q': q['q'], 'a': [{'t': o['t']} for o in q['a']]} for q in SPIRIT_QUIZ_QUESTIONS],
        'total': len(SPIRIT_QUIZ_QUESTIONS),
    }


class GeocodeBody(BaseModel):
    city: str


@api.post('/astro/geocode')
async def astro_geocode(body: GeocodeBody, user=Depends(get_current_user)):
    g = natal_geocode(body.city)
    if not g:
        raise HTTPException(404, 'Could not find that city — try a more specific name (e.g. "Nashville, TN")')
    return g


class NatalChartBody(BaseModel):
    birth_date: str   # YYYY-MM-DD
    birth_time: str   # HH:MM (24h, local)
    city: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None


@api.post('/astro/chart')
async def astro_chart(body: NatalChartBody, user=Depends(get_current_user)):
    lat, lon, place_label = body.lat, body.lon, body.city
    if (lat is None or lon is None) and body.city:
        g = natal_geocode(body.city)
        if not g:
            raise HTTPException(404, 'Could not geocode that city')
        lat, lon, place_label = g['lat'], g['lon'], g['display']
    if lat is None or lon is None:
        raise HTTPException(400, 'Provide city OR lat+lon')
    chart: dict = {}
    try:
        chart = natal_compute_chart(body.birth_date, body.birth_time, lat, lon)
    except Exception as e:
        raise HTTPException(400, f'Could not compute chart: {e}')
    chart['birth']['place'] = place_label
    # Save to user profile
    await users_col.update_one(
        {'id': user['id']},
        {'$set': {'natal_chart': chart, 'natal_updated_at': now_iso()}},
    )
    return chart


class SpiritQuizBody(BaseModel):
    answers: List[int]


@api.post('/astro/quiz')
async def astro_quiz_submit(body: SpiritQuizBody, user=Depends(get_current_user)):
    result: dict = {}
    try:
        result = spirit_score_quiz(body.answers)
    except ValueError as e:
        raise HTTPException(400, str(e))
    await users_col.update_one(
        {'id': user['id']},
        {'$set': {'spirit_profile': result, 'spirit_updated_at': now_iso()}},
    )
    return result


@api.get('/astro/profile')
async def astro_get_profile(user=Depends(get_current_user)):
    """Fetch the saved natal chart + spirit profile for the logged-in user."""
    fresh = await users_col.find_one({'id': user['id']}, {'_id': 0, 'natal_chart': 1, 'spirit_profile': 1, 'chart_interpretation': 1, 'profile_interpretation': 1})
    return {
        'natal_chart':    (fresh or {}).get('natal_chart'),
        'spirit_profile': (fresh or {}).get('spirit_profile'),
        'chart_interpretation':   (fresh or {}).get('chart_interpretation'),
        'profile_interpretation': (fresh or {}).get('profile_interpretation'),
    }


@api.post('/astro/chart/interpret')
async def astro_chart_interpret(user=Depends(get_current_user)):
    """Generate a deep LLM-narrated interpretation of the user's saved natal chart."""
    doc = await users_col.find_one({'id': user['id']}, {'_id': 0, 'natal_chart': 1})
    chart = (doc or {}).get('natal_chart')
    if not chart:
        raise HTTPException(400, 'Compute your chart first')
    text: str = ''
    try:
        text = await interpret_natal_chart(user['id'] + ':chart', chart)
    except Exception as e:
        logger.exception('chart interpret failed')
        raise HTTPException(500, f'Interpretation failed: {e}')
    await users_col.update_one({'id': user['id']}, {'$set': {'chart_interpretation': text, 'chart_interpretation_at': now_iso()}})
    return {'interpretation': text}


@api.post('/astro/quiz/interpret')
async def astro_quiz_interpret(user=Depends(get_current_user)):
    """Generate a deep LLM-narrated interpretation of the user's Spirit Quiz profile."""
    doc = await users_col.find_one({'id': user['id']}, {'_id': 0, 'spirit_profile': 1})
    profile = (doc or {}).get('spirit_profile')
    if not profile:
        raise HTTPException(400, 'Take the Spirit Quiz first')
    text: str = ''
    try:
        text = await interpret_spirit_profile(user['id'] + ':spirit', profile)
    except Exception as e:
        logger.exception('spirit interpret failed')
        raise HTTPException(500, f'Interpretation failed: {e}')
    await users_col.update_one({'id': user['id']}, {'$set': {'profile_interpretation': text, 'profile_interpretation_at': now_iso()}})
    return {'interpretation': text}


# -------- Astrology + Spirit Quiz (Phase 15) --------


# -------- Studio Canvas Refinement (Phase 17) --------

class StudioRefineMessage(BaseModel):
    role: str  # 'user' | 'assistant'
    text: str

class StudioRefineBody(BaseModel):
    kind: str  # see STUDIO_REFINE_KIND_LABELS in llm_service
    canvas_text: str
    messages: List[StudioRefineMessage] = []
    user_message: str
    session_id: Optional[str] = None  # stable per-canvas session id (optional)


# Refine `kind`s whose studio is in llm_service.LIGHT_PERSONA_MODES (Tarot,
# Songwriting, Ad, Music Video) — cost fix: short honesty rule instead of the
# full ~1,838-token growth/CBT framework. Everything else (journal, story,
# analyze, chat, book_section) keeps the full framework, unchanged.
LIGHT_REFINE_KINDS = {
    'star_chart', 'spirit_quiz', 'tarot_pull', 'tarot_interpret',
    'song_poetry', 'song_lyrics', 'ad', 'music_video',
}


@api.post('/studio/refine')
async def studio_refine(body: StudioRefineBody, user=Depends(get_current_user)):
    """Refine any studio canvas via back-and-forth chat.

    Returns:
        - assistant_message: text reply (markdown)
        - updated_canvas: optional revised canvas markdown (if assistant proposed a revision)
    """
    if not body.user_message or not body.user_message.strip():
        raise HTTPException(400, 'user_message is required')
    if not body.kind:
        raise HTTPException(400, 'kind is required')

    session_id = body.session_id or f"{user['id']}:studio:{body.kind}"
    history = [{'role': m.role, 'text': m.text} for m in (body.messages or [])]
    assistant_message: str = ''
    updated_canvas: Optional[str] = None
    try:
        profile = await _load_user_profile(user['id'])
        personal = format_personal_context(
            profile.get('natal_chart'), profile.get('spirit_profile'), profile.get('memory_digest'),
            full=(body.kind not in LIGHT_REFINE_KINDS),
        )
        assistant_message, updated_canvas = await chat_studio_refine(
            session_id=session_id,
            kind=body.kind,
            canvas_text=body.canvas_text or '',
            history=history,
            user_message=body.user_message,
            personal_context=personal,
        )
    except Exception as e:
        logger.exception('studio refine failed')
        raise HTTPException(500, f'Refine failed: {e}')

    return {
        'assistant_message': assistant_message,
        'updated_canvas': updated_canvas,
    }


# -------- Subject Chat ("ask about this") --------
# Reusable, context-aware chat bar embedded at the bottom of subject-specific
# pages (a Person's profile, a Self-Improvement report). Carries the full
# growth persona + cross-app Memory Profile (same as every other studio) PLUS
# a focused block of context about the specific subject being viewed. Thread
# history is kept client-side (same pattern as Studio Canvas Refine) — no new
# DB collection needed. Each exchange still feeds back into cross-app memory
# so insights surfaced here aren't siloed from the rest of the app.

class SubjectChatMessage(BaseModel):
    role: str  # 'user' | 'assistant'
    text: str

class SubjectChatBody(BaseModel):
    subject_type: str            # e.g. 'person' | 'selfimprovement_report'
    subject_label: str           # e.g. a person's name, or "My Red Flags"
    subject_context: Optional[str] = None  # free-text context specific to this subject
    messages: List[SubjectChatMessage] = []
    user_message: str
    session_id: Optional[str] = None
    model: Optional[str] = None
    conversation_id: Optional[str] = None


@api.post('/subject-chat')
async def subject_chat(body: SubjectChatBody, user=Depends(get_current_user)):
    if not body.user_message or not body.user_message.strip():
        raise HTTPException(400, 'user_message is required')
    if not body.subject_type or not body.subject_label:
        raise HTTPException(400, 'subject_type and subject_label are required')

    session_id = body.session_id or f"{user['id']}:subject:{body.subject_type}:{make_id()}"
    history = [{'role': m.role, 'content': m.text} for m in (body.messages or []) if m.text]
    # Every "Ask about…" thread is saved to the user's history like any other chat.
    conv_id = body.conversation_id
    if not conv_id or not await convs_col.find_one({'id': conv_id, 'user_id': user['id']}, {'_id': 1}):
        conv_id = make_id()
        await convs_col.insert_one({
            'id': conv_id, 'user_id': user['id'], 'title': f'Ask: {body.subject_label}'[:120],
            'mode': 'chat', 'subject_type': body.subject_type, 'subject_label': body.subject_label[:120],
            'subject_context': (body.subject_context or '')[:8000], 'created_at': now_iso(), 'updated_at': now_iso(),
        })
    await _save_message(conv_id, 'user', body.user_message, mode='chat')
    try:
        user_profile = await _load_user_profile(user['id'])
        reply = await chat_subject(
            session_id, history, body.user_message,
            subject_label=body.subject_label, subject_type=body.subject_type,
            subject_context=(body.subject_context or '')[:8000],
            model_key=body.model, user_profile=user_profile,
        )
    except Exception as e:
        logger.exception('subject_chat failed')
        raise HTTPException(500, f'Chat failed: {e}')

    # Feed this exchange into cross-app memory, same as every other studio —
    # a person-focused chat is exactly the kind of exchange that SHOULD
    # strengthen connected memory (related_person linkage).
    asyncio.create_task(update_memory_from_exchange(
        db, user['id'], body.user_message, reply, mode=f'subject:{body.subject_type}',
    ))
    await _save_message(conv_id, 'assistant', reply, mode='chat')
    return {'assistant_message': reply, 'conversation_id': conv_id}


# -------- Mount --------
app.include_router(api)

# Payments (Stripe subscriptions + paywall)
from payments import build_router as _build_payments_router  # noqa: E402
app.include_router(_build_payments_router(get_current_user, db))

# Admin billing — earnings dashboard + promo code management (admin cookie auth).
from admin_billing import build_router as _build_admin_billing_router  # noqa: E402
app.include_router(_build_admin_billing_router(db))

# Pets (Animal Kingdom — Save My Pets)
from pets import build_router as _build_pets_router  # noqa: E402
app.include_router(_build_pets_router(get_current_user, db))

# User-scoped extras: vaccination reminders, skin profile, cloud tarot spreads
from user_data import build_router as _build_user_data_router  # noqa: E402
app.include_router(_build_user_data_router(get_current_user, db))

# Self Improvement Studio — takes stock of everything the user has written
# across every studio and reflects it back (overview, red flags, daily
# encouragement, "how to be a better X", resources).
from self_improvement import build_router as _build_self_improvement_router  # noqa: E402
app.include_router(_build_self_improvement_router(get_current_user, db))

# Reminders & Schedule Studio — calendar, one-time & repeating events,
# notes on every item, and real Web Push alarms (free, self-hosted VAPID).
import schedule as _schedule_module  # noqa: E402
from schedule import build_router as _build_schedule_router  # noqa: E402
_schedule_module.configure_vapid(
    os.environ.get('VAPID_PRIVATE_KEY', ''),
    os.environ.get('VAPID_PUBLIC_KEY', ''),
    os.environ.get('VAPID_CLAIM_EMAIL', 'admin@brightmind.dev'),
)
app.include_router(_build_schedule_router(get_current_user, db))

# Book Builder — Writing Studio's manuscript-assembly workspace (combine
# journal/story/article entries or fresh text into one illustrated book).
from book_builder import build_router as _build_book_builder_router  # noqa: E402
app.include_router(_build_book_builder_router(get_current_user, db))

# Snapshots — one-shot shareable links for standalone studio outputs that
# aren't backed by a saved conversation (Star Chart, Spirit Quiz, Self
# Improvement reports, "Better Me" guides).
from snapshots import build_router as _build_snapshots_router  # noqa: E402
app.include_router(_build_snapshots_router(get_current_user, db))

# Live Conversation Analysis — Analysis Studio's near-real-time pattern
# detector (rolling transcript chunks in, "what was said / pattern /
# suggestion" out).
from live_analysis import build_router as _build_live_analysis_router  # noqa: E402
app.include_router(_build_live_analysis_router(get_current_user, db))

# Workshop 3D parts — structured, movable 3D pieces for DIY builds.
from workshop import build_router as _build_workshop_router  # noqa: E402
app.include_router(_build_workshop_router(get_current_user, db))

# Getting to Know You — Self Improvement / Writing sub-studio that compiles
# documents, photos, notes, and past chats about a specific person into a
# synthesized timeline + memoir.
from getting_to_know_you import build_router as _build_gtky_router  # noqa: E402
app.include_router(_build_gtky_router(get_current_user, db))

# Face Analysis Studio — on-device face-landmark scan (browser-only, no
# photo ever leaves the device) + a fun, entertainment-only AI "Face
# Insights" reading generated from the resulting geometric ratios.
from face_analysis import build_router as _build_face_analysis_router  # noqa: E402
app.include_router(_build_face_analysis_router(get_current_user, db))

from memory_service import build_router as _build_memory_router  # noqa: E402
app.include_router(_build_memory_router(get_current_user, db))

# Voice Service — TTS for the full-screen Presence Layer / 3D Companion
# Voice Mode (pairs with the existing /api/transcribe STT endpoint above).
from voice_service import build_router as _build_voice_router  # noqa: E402
app.include_router(_build_voice_router(get_current_user))

# Password reset — "Forgot password" email flow (SendGrid when configured,
# else an on-screen dev-link fallback) + admin lookup/reset-password tools.
from password_reset import build_router as _build_password_reset_router  # noqa: E402
app.include_router(_build_password_reset_router(db, require_admin))

# CORS — when CORS_ORIGINS is the wildcard '*', browsers (correctly) reject
# `Access-Control-Allow-Credentials: true` paired with `Access-Control-Allow-Origin: *`.
# We use httpOnly cookies for auth, so the safe behaviour is:
#   - if specific origins are listed → enable credentials
#   - if wildcard / unset           → use allow_origin_regex='.*' which lets
#                                     Starlette echo the request origin back,
#                                     making credentialed requests work.
_cors_raw = os.environ.get('CORS_ORIGINS', '*').strip()
_cors_origins = [o.strip() for o in _cors_raw.split(',') if o.strip() and o.strip() != '*']
_cors_kwargs: dict = {
    'allow_credentials': True,
    'allow_methods': ['*'],
    'allow_headers': ['*'],
}
if _cors_origins:
    _cors_kwargs['allow_origins'] = _cors_origins
else:
    # Wildcard mode: echo origin so credentialed requests still work.
    _cors_kwargs['allow_origin_regex'] = '.*'
    _cors_kwargs['allow_origins'] = []


# -------- Private-site lockdown --------
# When ALLOWED_EMAILS is set, only those accounts can use the API; everyone else gets 401.
ALLOWED_EMAILS = {e.strip().lower() for e in os.environ.get('ALLOWED_EMAILS', '').split(',') if e.strip()}
_OPEN_PATHS = {'/api/', '/api/health', '/api/health/db', '/api/auth/login', '/api/auth/logout', '/api/auth/signup',
               '/api/auth/forgot-password', '/api/auth/reset-password', '/api/stripe/webhook'}
PRIVATE_MSG = 'This site is private right now.'


def _site_allows(email: str) -> bool:
    return not ALLOWED_EMAILS or (email or '').strip().lower() in ALLOWED_EMAILS


@app.middleware('http')
async def private_site_lockdown(request, call_next):
    path = request.url.path
    if ALLOWED_EMAILS and request.method != 'OPTIONS' and path.startswith('/api') and path not in _OPEN_PATHS:
        token = request.cookies.get(AUTH_COOKIE_NAME)
        header = request.headers.get('authorization') or ''
        if not token and header.lower().startswith('bearer '):
            token = header[7:].strip()
        data = decode_token(token) if token else None
        if not data or not _site_allows(data.get('email')):
            return JSONResponse({'detail': PRIVATE_MSG}, status_code=401)
    return await call_next(request)


app.add_middleware(CORSMiddleware, **_cors_kwargs)


# -------- Startup account seeding --------
# Production runs on a SEPARATE database from preview, so the special accounts
# (admin + Honored Guest) must exist automatically on boot. Idempotent: only
# creates what is missing, never overwrites existing users or passwords.
SEED_ADMIN_EMAIL = os.environ.get('SEED_ADMIN_EMAIL', 'admin@brightmind.dev').strip().lower()
SEED_ADMIN_PASSWORD = os.environ.get('SEED_ADMIN_PASSWORD', 'admin1234')
SEED_GUEST_PASSWORD = os.environ.get('SEED_GUEST_PASSWORD', 'me')
# Comma-separated list of emails that should ALWAYS be admins (free access).
ADMIN_EMAILS = {e.strip().lower() for e in os.environ.get('ADMIN_EMAILS', '').split(',') if e.strip()}
ADMIN_EMAILS.add(SEED_ADMIN_EMAIL)


@app.on_event('startup')
async def seed_accounts():
    try:
        # Create every admin-list account that doesn't exist yet (fresh DBs).
        for admin_email in sorted(ADMIN_EMAILS):
            if not await users_col.find_one({'email': admin_email}):
                await users_col.insert_one({
                    'id': make_id(),
                    'email': admin_email,
                    'name': admin_email.split('@')[0],
                    'password_hash': hash_password(SEED_ADMIN_PASSWORD),
                    'is_admin': True,
                    'created_at': now_iso(),
                })
                logger.info('Seeded admin account: %s', admin_email)

        if not await users_col.find_one({'email': GUEST_EMAIL}):
            await users_col.insert_one({
                'id': make_id(),
                'email': GUEST_EMAIL,
                'name': 'Honored Guest',
                'password_hash': hash_password(SEED_GUEST_PASSWORD),
                'is_guest': True,
                'guest_login_count': 0,
                'created_at': now_iso(),
            })
            logger.info('Seeded Honored Guest account')

        # Promote any pre-registered emails on the admin list.
        result = await users_col.update_many(
            {'email': {'$in': list(ADMIN_EMAILS)}, 'is_admin': {'$ne': True}},
            {'$set': {'is_admin': True}},
        )
        if result.modified_count:
            logger.info('Promoted %d account(s) to admin', result.modified_count)
    except Exception:
        # Never block boot on seeding — health endpoints must stay alive.
        logger.exception('Account seeding failed (non-fatal)')


@app.on_event('startup')
async def _ensure_message_indexes():
    # messages.conversation_id had no index, so every history load
    # (_load_history, used by analyze/vision/chat/studio endpoints) did a
    # full collection scan sorted by created_at — slow enough on a
    # non-trivial collection to blow past the driver's query timeout and
    # surface as a 500 to the user. This index makes that query selective.
    try:
        await msgs_col.create_index([('conversation_id', 1), ('created_at', 1)])
        logger.info('Ensured messages(conversation_id, created_at) index')
    except Exception:
        logger.exception('Could not ensure messages index (non-fatal)')


@app.on_event('startup')
async def _ensure_goals_indexes():
    # Goal-Oriented Memory: goals are read on nearly every chat turn (via
    # get_memory_digest) and written to after every exchange — index by
    # (user_id, updated_at) so both paths stay fast as goals accumulate.
    try:
        await db.goals.create_index([('user_id', 1), ('updated_at', -1)])
        logger.info('Ensured goals(user_id, updated_at) index')
    except Exception:
        logger.exception('Could not ensure goals index (non-fatal)')


@app.on_event('startup')
async def _ensure_usage_daily_index():
    # Usage Safety Net: checked on every single user message — unique
    # (user_id, date) keeps the daily counter lookup/upsert O(1).
    try:
        await db.usage_daily.create_index([('user_id', 1), ('date', 1)], unique=True)
        logger.info('Ensured usage_daily(user_id, date) unique index')
    except Exception:
        logger.exception('Could not ensure usage_daily index (non-fatal)')


@app.on_event('startup')
async def _start_schedule_reminder_loop():
    # Background task: checks every 30s for due reminders and sends real
    # Web Push notifications. Never blocks boot if it fails to start.
    try:
        asyncio.create_task(_schedule_module.reminder_scheduler_loop(db))
        logger.info('Schedule reminder background loop scheduled')
    except Exception:
        logger.exception('Could not start schedule reminder loop (non-fatal)')


@app.on_event('shutdown')
async def shutdown_db():
    client.close()
