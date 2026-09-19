"""Snapshots router — lightweight, single-shot shareable links for studio
surfaces that render a piece of generated content but don't already back
onto a saved conversation (Star Chart / Spirit Quiz canvases, Self
Improvement reports, "How to be a better X" guides, etc.).

Unlike conversation sharing (toggle on/off, regenerate), a snapshot is a
one-shot export: creating one immediately mints a public, read-only link.
The owner can revoke it any time.

  POST   /api/snapshots                 — create + get a public share link
  DELETE /api/snapshots/{id}            — revoke (owner only)
  GET    /api/snapshots/public/{token}  — public, no auth — the viewer reads this
"""
import uuid as _uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _make_id() -> str:
    return str(_uuid.uuid4())


class SnapshotCreate(BaseModel):
    title: str
    content: str
    source: Optional[str] = None


def build_router(get_current_user, db):
    router = APIRouter()
    snaps_col = db.snapshots
    users_col = db.users

    @router.post('/api/snapshots')
    async def create_snapshot(body: SnapshotCreate, user=Depends(get_current_user)):
        content = (body.content or '').strip()
        if not content:
            raise HTTPException(400, 'Nothing to share yet')
        doc = {
            'id': _make_id(),
            'user_id': user['id'],
            'title': (body.title or 'Untitled').strip()[:200],
            'content': content,
            'source': body.source,
            'share_token': _make_id(),
            'created_at': _now_iso(),
        }
        await snaps_col.insert_one(doc)
        return {'id': doc['id'], 'share_token': doc['share_token']}

    @router.delete('/api/snapshots/{snapshot_id}')
    async def revoke_snapshot(snapshot_id: str, user=Depends(get_current_user)):
        res = await snaps_col.delete_one({'id': snapshot_id, 'user_id': user['id']})
        if res.deleted_count == 0:
            raise HTTPException(404, 'Not found')
        return {'ok': True}

    @router.get('/api/snapshots/public/{token}')
    async def get_public_snapshot(token: str):
        doc = await snaps_col.find_one({'share_token': token}, {'_id': 0})
        if not doc:
            raise HTTPException(404, 'This link is dead or never existed')
        author = await users_col.find_one({'id': doc['user_id']}, {'_id': 0, 'name': 1})
        return {
            'title': doc['title'],
            'content': doc['content'],
            'source': doc.get('source'),
            'created_at': doc['created_at'],
            'author_name': (author or {}).get('name') or 'Anonymous',
        }

    return router
