"""Reminders & Schedule Studio router.

A calendar + reminders tool: one-time events, simple repeating events
(daily/weekly/monthly), notes on every item, and REAL browser push
notifications (via the free, self-hosted Web Push / VAPID protocol —
no third-party notification service, no per-message cost) that fire even
when the app tab isn't focused or open, plus an in-app alarm fallback
while the tab IS open (handled client-side).

Endpoints (all require auth):
  GET    /api/schedule/items                — list all items for the user
  POST   /api/schedule/items                 — create item
  PATCH  /api/schedule/items/{id}             — partial update
  DELETE /api/schedule/items/{id}             — delete
  POST   /api/schedule/items/{id}/skip        — skip/complete a single occurrence (repeating items)
  POST   /api/schedule/timezone               — store the browser's IANA timezone for accurate alarm timing
  GET    /api/push/vapid-public-key           — public key for subscribing on the client
  POST   /api/push/subscribe                  — save a push subscription for this browser/device
  POST   /api/push/unsubscribe                — remove a push subscription
  POST   /api/push/test                       — send a one-off test push to all of the user's devices

Background: `reminder_scheduler_loop(db)` — an asyncio task started at
app startup that ticks every 30s, computes (per-user timezone) whether
any item's reminder is due right now, and sends a real Web Push
notification exactly once per occurrence.
"""
import asyncio
import json
import logging
import uuid
from datetime import date, datetime, timedelta, timezone as dt_timezone
from typing import List, Optional
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from pywebpush import webpush, WebPushException

logger = logging.getLogger('brightmind.schedule')

VAPID_PRIVATE_KEY = None
VAPID_PUBLIC_KEY = None
VAPID_CLAIM_EMAIL = None
SCHEDULER_TICK_SECONDS = 30
GRACE_SECONDS = 90  # must be > tick interval so no due reminder is skipped


def configure_vapid(private_key: str, public_key: str, claim_email: str):
    global VAPID_PRIVATE_KEY, VAPID_PUBLIC_KEY, VAPID_CLAIM_EMAIL
    VAPID_PRIVATE_KEY = private_key
    VAPID_PUBLIC_KEY = public_key
    VAPID_CLAIM_EMAIL = claim_email


REPEAT_CHOICES = {'none', 'daily', 'weekly', 'monthly'}
REMIND_OFFSETS = {0, 10, 30, 60, 1440}


def _now_iso() -> str:
    return datetime.now(dt_timezone.utc).isoformat()


def _today_str() -> str:
    return date.today().isoformat()


def _monthly_match(today_local: date, anchor: date) -> bool:
    # Clamp anchor day to the last valid day of the current month (e.g. 31st -> 28th/30th in short months)
    import calendar
    last_day = calendar.monthrange(today_local.year, today_local.month)[1]
    target_day = min(anchor.day, last_day)
    return today_local.day == target_day


def occurrence_for_date(item: dict, today_local: date) -> Optional[str]:
    """Given an item and a local calendar date, return that date's ISO string
    if the item's repeat rule produces an occurrence on that date, else None."""
    try:
        anchor = date.fromisoformat(item['date'])
    except Exception:
        return None
    if today_local < anchor:
        return None
    repeat = item.get('repeat', 'none')
    if repeat == 'none':
        return item['date'] if today_local == anchor else None
    if repeat == 'daily':
        return today_local.isoformat()
    if repeat == 'weekly':
        return today_local.isoformat() if today_local.weekday() == anchor.weekday() else None
    if repeat == 'monthly':
        return today_local.isoformat() if _monthly_match(today_local, anchor) else None
    return None


async def _send_push_for_item(db, item: dict, occurrence_date: str):
    if not VAPID_PRIVATE_KEY:
        logger.warning('VAPID keys not configured — skipping push send')
        return
    subs = await db.push_subscriptions.find({'user_id': item['user_id']}, {'_id': 0}).to_list(length=20)
    if not subs:
        return
    when = item.get('time') or 'All day'
    payload = json.dumps({
        'title': f"⏰ {item['title']}",
        'body': item.get('notes') or f"Reminder for {occurrence_date} · {when}",
        'url': '/studio/schedule',
        'tag': f"bm-schedule-{item['id']}-{occurrence_date}",
    })
    stale_endpoints = []
    for sub in subs:
        try:
            webpush(
                subscription_info={'endpoint': sub['endpoint'], 'keys': sub['keys']},
                data=payload,
                vapid_private_key=VAPID_PRIVATE_KEY,
                vapid_claims={'sub': f'mailto:{VAPID_CLAIM_EMAIL}'},
            )
        except WebPushException as e:
            status = getattr(e.response, 'status_code', None)
            logger.warning(f'push failed for endpoint (status={status}): {e}')
            if status in (404, 410):
                stale_endpoints.append(sub['endpoint'])
        except Exception as e:
            logger.warning(f'push failed unexpectedly: {e}')
    if stale_endpoints:
        await db.push_subscriptions.delete_many({'endpoint': {'$in': stale_endpoints}})


async def reminder_scheduler_loop(db):
    """Runs forever as a background asyncio task. Ticks every SCHEDULER_TICK_SECONDS."""
    logger.info('Schedule reminder loop started')
    while True:
        try:
            await _tick(db)
        except Exception as e:
            logger.exception(f'reminder scheduler tick failed: {e}')
        await asyncio.sleep(SCHEDULER_TICK_SECONDS)


async def _tick(db):
    now_utc = datetime.now(dt_timezone.utc)
    items = await db.schedule_items.find({'remind': True}, {'_id': 0}).to_list(length=5000)
    if not items:
        return
    tz_cache = {}
    for item in items:
        if item.get('repeat', 'none') == 'none' and item.get('completed'):
            continue
        uid = item['user_id']
        if uid not in tz_cache:
            u = await db.users.find_one({'id': uid}, {'_id': 0, 'schedule_timezone': 1})
            tz_cache[uid] = (u or {}).get('schedule_timezone') or 'UTC'
        try:
            tz = ZoneInfo(tz_cache[uid])
        except Exception:
            tz = ZoneInfo('UTC')
        today_local = now_utc.astimezone(tz).date()
        occ_date = occurrence_for_date(item, today_local)
        if not occ_date:
            continue
        if occ_date in (item.get('skipped_dates') or []):
            continue
        occurrence_key = occ_date
        if item.get('last_notified_key') == occurrence_key:
            continue
        time_str = item.get('time') or '09:00'
        try:
            trigger_local = datetime.fromisoformat(f'{occ_date}T{time_str}:00').replace(tzinfo=tz)
        except Exception:
            continue
        offset_min = item.get('remind_offset_minutes') or 0
        trigger_utc = trigger_local.astimezone(dt_timezone.utc) - timedelta(minutes=offset_min)
        diff = (now_utc - trigger_utc).total_seconds()
        if 0 <= diff <= GRACE_SECONDS:
            await _send_push_for_item(db, item, occ_date)
            await db.schedule_items.update_one(
                {'id': item['id']}, {'$set': {'last_notified_key': occurrence_key}},
            )


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.schedule_items
    push_col = db.push_subscriptions

    class ItemIn(BaseModel):
        title: str = Field(..., min_length=1, max_length=200)
        notes: Optional[str] = Field(None, max_length=4000)
        date: str  # YYYY-MM-DD
        time: Optional[str] = None  # HH:MM, None = all-day
        all_day: bool = False
        remind: bool = True
        remind_offset_minutes: int = 0
        repeat: str = 'none'

    class ItemUpdate(BaseModel):
        title: Optional[str] = Field(None, min_length=1, max_length=200)
        notes: Optional[str] = Field(None, max_length=4000)
        date: Optional[str] = None
        time: Optional[str] = None
        clear_time: bool = False
        all_day: Optional[bool] = None
        remind: Optional[bool] = None
        remind_offset_minutes: Optional[int] = None
        repeat: Optional[str] = None
        completed: Optional[bool] = None

    def _validate(repeat: str, offset: int):
        if repeat not in REPEAT_CHOICES:
            raise HTTPException(400, f'repeat must be one of {sorted(REPEAT_CHOICES)}')
        if offset not in REMIND_OFFSETS:
            raise HTTPException(400, f'remind_offset_minutes must be one of {sorted(REMIND_OFFSETS)}')

    @router.get('/api/schedule/items')
    async def list_items(user=Depends(get_current_user)):
        items = await col.find({'user_id': user['id']}, {'_id': 0}).sort('date', 1).to_list(length=2000)
        return {'items': items}

    @router.post('/api/schedule/items')
    async def create_item(body: ItemIn, user=Depends(get_current_user)):
        _validate(body.repeat, body.remind_offset_minutes)
        try:
            date.fromisoformat(body.date)
        except Exception:
            raise HTTPException(400, 'date must be YYYY-MM-DD')
        doc = {
            'id': str(uuid.uuid4()),
            'user_id': user['id'],
            'title': body.title.strip(),
            'notes': (body.notes or '').strip() or None,
            'date': body.date,
            'time': body.time,
            'all_day': body.all_day or not body.time,
            'remind': body.remind,
            'remind_offset_minutes': body.remind_offset_minutes,
            'repeat': body.repeat,
            'completed': False,
            'skipped_dates': [],
            'last_notified_key': None,
            'created_at': _now_iso(),
            'updated_at': _now_iso(),
        }
        await col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    @router.patch('/api/schedule/items/{item_id}')
    async def update_item(item_id: str, body: ItemUpdate, user=Depends(get_current_user)):
        existing = await col.find_one({'id': item_id, 'user_id': user['id']})
        if not existing:
            raise HTTPException(404, 'Item not found')
        update: dict = {'updated_at': _now_iso()}
        if body.title is not None:
            update['title'] = body.title.strip()
        if body.notes is not None:
            update['notes'] = body.notes.strip() or None
        if body.date is not None:
            try:
                date.fromisoformat(body.date)
            except Exception:
                raise HTTPException(400, 'date must be YYYY-MM-DD')
            update['date'] = body.date
        if body.clear_time:
            update['time'] = None
            update['all_day'] = True
        elif body.time is not None:
            update['time'] = body.time
            update['all_day'] = False
        if body.all_day is not None and not body.clear_time:
            update['all_day'] = body.all_day
        if body.remind is not None:
            update['remind'] = body.remind
        if body.remind_offset_minutes is not None:
            if body.remind_offset_minutes not in REMIND_OFFSETS:
                raise HTTPException(400, f'remind_offset_minutes must be one of {sorted(REMIND_OFFSETS)}')
            update['remind_offset_minutes'] = body.remind_offset_minutes
        if body.repeat is not None:
            if body.repeat not in REPEAT_CHOICES:
                raise HTTPException(400, f'repeat must be one of {sorted(REPEAT_CHOICES)}')
            update['repeat'] = body.repeat
        if body.completed is not None:
            update['completed'] = body.completed
        # any substantive edit invalidates the "already notified" guard so edited items can re-alert
        if any(k in update for k in ('date', 'time', 'repeat', 'remind_offset_minutes')):
            update['last_notified_key'] = None
        await col.update_one({'id': item_id, 'user_id': user['id']}, {'$set': update})
        doc = await col.find_one({'id': item_id, 'user_id': user['id']}, {'_id': 0})
        return doc

    @router.delete('/api/schedule/items/{item_id}')
    async def delete_item(item_id: str, user=Depends(get_current_user)):
        res = await col.delete_one({'id': item_id, 'user_id': user['id']})
        if res.deleted_count == 0:
            raise HTTPException(404, 'Item not found')
        return {'ok': True}

    class SkipIn(BaseModel):
        occurrence_date: str

    @router.post('/api/schedule/items/{item_id}/skip')
    async def skip_occurrence(item_id: str, body: SkipIn, user=Depends(get_current_user)):
        existing = await col.find_one({'id': item_id, 'user_id': user['id']})
        if not existing:
            raise HTTPException(404, 'Item not found')
        skipped = set(existing.get('skipped_dates') or [])
        skipped.add(body.occurrence_date)
        await col.update_one(
            {'id': item_id, 'user_id': user['id']},
            {'$set': {'skipped_dates': sorted(skipped), 'updated_at': _now_iso()}},
        )
        doc = await col.find_one({'id': item_id, 'user_id': user['id']}, {'_id': 0})
        return doc

    class TimezoneIn(BaseModel):
        timezone: str = Field(..., max_length=64)

    @router.post('/api/schedule/timezone')
    async def set_timezone(body: TimezoneIn, user=Depends(get_current_user)):
        try:
            ZoneInfo(body.timezone)
        except Exception:
            raise HTTPException(400, 'Unrecognized timezone')
        await db.users.update_one({'id': user['id']}, {'$set': {'schedule_timezone': body.timezone}})
        return {'ok': True, 'timezone': body.timezone}

    # ─── Web Push ────────────────────────────────────────────────────────────

    @router.get('/api/push/vapid-public-key')
    async def vapid_public_key():
        if not VAPID_PUBLIC_KEY:
            raise HTTPException(503, 'Push notifications are not configured on this server')
        return {'public_key': VAPID_PUBLIC_KEY}

    class SubscribeIn(BaseModel):
        endpoint: str
        keys: dict

    @router.post('/api/push/subscribe')
    async def subscribe(body: SubscribeIn, user=Depends(get_current_user)):
        await push_col.update_one(
            {'endpoint': body.endpoint},
            {'$set': {
                'id': str(uuid.uuid4()), 'user_id': user['id'], 'endpoint': body.endpoint,
                'keys': body.keys, 'created_at': _now_iso(),
            }},
            upsert=True,
        )
        return {'ok': True}

    class UnsubscribeIn(BaseModel):
        endpoint: str

    @router.post('/api/push/unsubscribe')
    async def unsubscribe(body: UnsubscribeIn, user=Depends(get_current_user)):
        await push_col.delete_one({'endpoint': body.endpoint, 'user_id': user['id']})
        return {'ok': True}

    @router.post('/api/push/test')
    async def test_push(user=Depends(get_current_user)):
        subs = await push_col.find({'user_id': user['id']}, {'_id': 0}).to_list(length=20)
        if not subs:
            raise HTTPException(400, 'No push subscription found for this device yet — enable notifications first')
        if not VAPID_PRIVATE_KEY:
            raise HTTPException(503, 'Push notifications are not configured on this server')
        payload = json.dumps({
            'title': '🔔 Test reminder',
            'body': "This is what your alarms will look like. You're all set!",
            'url': '/studio/schedule',
            'tag': 'bm-schedule-test',
        })
        sent = 0
        for sub in subs:
            try:
                webpush(
                    subscription_info={'endpoint': sub['endpoint'], 'keys': sub['keys']},
                    data=payload,
                    vapid_private_key=VAPID_PRIVATE_KEY,
                    vapid_claims={'sub': f'mailto:{VAPID_CLAIM_EMAIL}'},
                )
                sent += 1
            except WebPushException as e:
                logger.warning(f'test push failed: {e}')
        if sent == 0:
            raise HTTPException(500, 'Could not deliver test push to any registered device')
        return {'ok': True, 'sent': sent}

    return router
