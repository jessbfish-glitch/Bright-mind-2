"""Getting to Know You router — Self Improvement / Writing sub-studio.

Lets a user compile everything they know about a specific person — old
documents, photos, screenshots of past chats, or pasted text — into one
running profile, then ask the AI to synthesize it into:
  1. An ANALYTICAL TIMELINE (chronological, factual, sourced)
  2. A narrative MEMOIR (warm, readable prose)

Design notes (kept intentionally lean to save LLM credits):
  - Each entry is turned into plain extracted_text ONCE, at upload time —
    a paste/note costs nothing (no LLM call); a photo/document costs
    exactly ONE vision or PDF call.
  - Synthesize is a SINGLE combined LLM call that returns both the timeline
    and the memoir in one JSON response, instead of two separate calls.
  - No new file-storage system: photos/documents are read once, converted
    to extracted_text via the LLM, and NOT retained (per product decision
    to skip media storage for now).

  GET    /api/gtky/profiles                       — list my profiles
  POST   /api/gtky/profiles                       — create a new profile
  GET    /api/gtky/profiles/{id}                   — get one (incl. entries)
  PATCH  /api/gtky/profiles/{id}                   — update name/relationship/notes
  DELETE /api/gtky/profiles/{id}
  POST   /api/gtky/profiles/{id}/entries           — add an entry (paste | photo(s) | pdf)
  DELETE /api/gtky/profiles/{id}/entries/{eid}
  POST   /api/gtky/profiles/{id}/synthesize        — generate timeline + memoir
"""
import base64
import json
import logging
import uuid as _uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from emergentintegrations.llm.chat import LlmChat, UserMessage
from llm_common import API_KEY
from llm_service import chat_vision, chat_pdf

logger = logging.getLogger('brightmind.gtky')

MAX_PROFILES = 40
MAX_ENTRIES = 60
MAX_IMAGES_PER_ENTRY = 10
MAX_PDF_BYTES = 20 * 1024 * 1024
MAX_IMAGE_BYTES = 8 * 1024 * 1024

KIND_LABEL = {
    'note': 'Note',
    'chat_paste': 'Past conversation',
    'photo': 'Photo',
    'document': 'Document',
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _make_id() -> str:
    return str(_uuid.uuid4())


def _strip_json_fence(raw: str) -> str:
    raw = (raw or '').strip()
    if raw.startswith('```'):
        raw = raw.strip('`')
        if raw.lower().startswith('json'):
            raw = raw[4:].lstrip()
    return raw


def build_router(get_current_user, db):
    router = APIRouter()
    profiles_col = db.gtky_profiles

    async def _get_owned(profile_id: str, user_id: str) -> dict:
        doc = await profiles_col.find_one({'id': profile_id, 'user_id': user_id})
        if not doc:
            raise HTTPException(404, 'Profile not found')
        return doc

    def _entry_or_404(profile: dict, entry_id: str) -> dict:
        entry = next((e for e in profile.get('entries', []) if e['id'] == entry_id), None)
        if not entry:
            raise HTTPException(404, 'Entry not found')
        return entry

    # ---------------------------------------------------------------- CRUD --

    class CreateProfileReq(BaseModel):
        subject_name: str
        relationship: str = ''

    @router.get('/api/gtky/profiles')
    async def list_profiles(user=Depends(get_current_user)):
        docs = await profiles_col.find({'user_id': user['id']}, {'_id': 0}).sort('updated_at', -1).to_list(length=100)
        out = []
        for d in docs:
            out.append({
                'id': d['id'],
                'subject_name': d.get('subject_name'),
                'relationship': d.get('relationship'),
                'entries_count': len(d.get('entries') or []),
                'has_synthesis': bool(d.get('timeline_markdown') or d.get('memoir_markdown')),
                'generated_at': d.get('generated_at'),
                'created_at': d.get('created_at'),
                'updated_at': d.get('updated_at'),
            })
        return out

    @router.post('/api/gtky/profiles')
    async def create_profile(body: CreateProfileReq, user=Depends(get_current_user)):
        existing = await profiles_col.count_documents({'user_id': user['id']})
        if existing >= MAX_PROFILES:
            raise HTTPException(400, f'Max {MAX_PROFILES} people at once — delete one first')
        name = (body.subject_name or '').strip()
        if not name:
            raise HTTPException(400, "Give this person a name (or nickname) first")
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'], 'subject_name': name[:120],
            'relationship': (body.relationship or '').strip()[:120], 'notes': '',
            'entries': [], 'timeline_markdown': None, 'memoir_markdown': None, 'generated_at': None,
            'created_at': now, 'updated_at': now,
        }
        await profiles_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    @router.get('/api/gtky/profiles/{profile_id}')
    async def get_profile(profile_id: str, user=Depends(get_current_user)):
        doc = await _get_owned(profile_id, user['id'])
        doc.pop('_id', None)
        doc['entries'] = sorted(doc.get('entries', []), key=lambda e: e.get('created_at', ''))
        return doc

    class UpdateProfileReq(BaseModel):
        subject_name: Optional[str] = None
        relationship: Optional[str] = None
        notes: Optional[str] = None

    @router.patch('/api/gtky/profiles/{profile_id}')
    async def update_profile(profile_id: str, body: UpdateProfileReq, user=Depends(get_current_user)):
        await _get_owned(profile_id, user['id'])
        patch = {k: v for k, v in body.dict(exclude_unset=True).items()}
        if patch:
            patch['updated_at'] = _now_iso()
            await profiles_col.update_one({'id': profile_id}, {'$set': patch})
        doc = await profiles_col.find_one({'id': profile_id}, {'_id': 0})
        return doc

    @router.delete('/api/gtky/profiles/{profile_id}')
    async def delete_profile(profile_id: str, user=Depends(get_current_user)):
        await profiles_col.delete_one({'id': profile_id, 'user_id': user['id']})
        return {'ok': True}

    # ------------------------------------------------------------ Entries --

    @router.post('/api/gtky/profiles/{profile_id}/entries')
    async def add_entry(
        profile_id: str,
        kind: str = Form('note'),          # note | chat_paste | photo | document
        label: str = Form(''),
        text: str = Form(''),
        image: Optional[UploadFile] = File(None),
        images: List[UploadFile] = File(default_factory=list),
        pdf: Optional[UploadFile] = File(None),
        user=Depends(get_current_user),
    ):
        proj = await _get_owned(profile_id, user['id'])
        if len(proj.get('entries') or []) >= MAX_ENTRIES:
            raise HTTPException(400, f'Max {MAX_ENTRIES} entries per person — synthesize or remove some first')

        files: List[UploadFile] = []
        if image is not None and getattr(image, 'filename', None):
            files.append(image)
        for f in (images or []):
            if f and getattr(f, 'filename', None):
                files.append(f)
        if len(files) > MAX_IMAGES_PER_ENTRY:
            raise HTTPException(400, f'Max {MAX_IMAGES_PER_ENTRY} photos per entry')

        subject = proj.get('subject_name') or 'this person'
        extracted_text = ''
        source_name = None
        final_kind = kind

        if files:
            images_b64 = []
            for f in files:
                raw = await f.read()
                if len(raw) > MAX_IMAGE_BYTES:
                    raise HTTPException(400, f'Photo too large (max 8MB): {f.filename}')
                if raw:
                    images_b64.append(base64.b64encode(raw).decode('utf-8'))
            if not images_b64:
                raise HTTPException(400, 'That photo upload came through empty — try again')
            source_name = files[0].filename if len(files) == 1 else f'{len(files)} photos'
            prompt = (
                f"These photo(s) relate to {subject}"
                + (f" \u2014 labeled: {label.strip()}" if label.strip() else "") + ". "
                "Carefully extract everything useful for building this person's timeline and memoir: any "
                "visible text (transcribe legibly), dates, names, places, events, and — for personal photos "
                "— what's happening, who/what is shown, and the apparent context or mood. Be thorough but "
                "concise. Don't invent anything you can't actually see."
            )
            try:
                extracted_text = await chat_vision(f'gtky-extract-{_make_id()}', [], prompt, images_b64=images_b64)
            except Exception:
                logger.exception('gtky: vision extraction failed')
                raise HTTPException(500, 'Could not read that photo — try again')
            final_kind = kind if kind in ('photo', 'document') else 'photo'
        elif pdf is not None and getattr(pdf, 'filename', None):
            raw = await pdf.read()
            if not raw:
                raise HTTPException(400, 'That document came through empty — try again')
            if len(raw) > MAX_PDF_BYTES:
                raise HTTPException(400, 'Document too large (max 20MB)')
            source_name = pdf.filename
            prompt = (
                f"This document relates to {subject}"
                + (f" \u2014 labeled: {label.strip()}" if label.strip() else "") + ". "
                "Extract every useful fact for building this person's timeline and memoir: dates, names, "
                "places, events, and key quoted passages. Be thorough but concise."
            )
            try:
                extracted_text = await chat_pdf(
                    f'gtky-extract-{_make_id()}', [], prompt, raw, filename=pdf.filename or 'document.pdf',
                )
            except Exception:
                logger.exception('gtky: pdf extraction failed')
                raise HTTPException(500, 'Could not read that document — try again')
            final_kind = 'document'
        else:
            extracted_text = (text or '').strip()
            if not extracted_text:
                raise HTTPException(400, 'Paste some text, or attach a photo/document')
            final_kind = kind if kind in ('note', 'chat_paste') else 'note'

        entry = {
            'id': _make_id(), 'kind': final_kind, 'label': (label or '').strip()[:120],
            'source_name': source_name, 'extracted_text': (extracted_text or '').strip(),
            'created_at': _now_iso(),
        }
        await profiles_col.update_one(
            {'id': profile_id}, {'$push': {'entries': entry}, '$set': {'updated_at': _now_iso()}},
        )
        return entry

    @router.delete('/api/gtky/profiles/{profile_id}/entries/{entry_id}')
    async def delete_entry(profile_id: str, entry_id: str, user=Depends(get_current_user)):
        proj = await _get_owned(profile_id, user['id'])
        _entry_or_404(proj, entry_id)
        remaining = [e for e in proj.get('entries', []) if e['id'] != entry_id]
        await profiles_col.update_one({'id': profile_id}, {'$set': {'entries': remaining, 'updated_at': _now_iso()}})
        return {'ok': True}

    # ---------------------------------------------------------- Synthesize --

    @router.post('/api/gtky/profiles/{profile_id}/synthesize')
    async def synthesize(profile_id: str, user=Depends(get_current_user)):
        proj = await _get_owned(profile_id, user['id'])
        entries = sorted(proj.get('entries', []), key=lambda e: e.get('created_at', ''))
        if not entries:
            raise HTTPException(400, 'Add at least one photo, document, or note first')

        subject = proj.get('subject_name') or 'this person'
        relationship = proj.get('relationship') or ''
        notes = proj.get('notes') or ''

        listing_parts = []
        for i, e in enumerate(entries):
            head = f"[{i + 1}] {KIND_LABEL.get(e['kind'], 'Note')}"
            if e.get('label'):
                head += f" \u2014 {e['label']}"
            if e.get('source_name'):
                head += f" ({e['source_name']})"
            listing_parts.append(f"{head}\n{(e.get('extracted_text') or '')[:4000]}")
        corpus = '\n\n---\n\n'.join(listing_parts)

        sys_msg = (
            "You are a thoughtful personal historian and memoir writer. The user has compiled a set of "
            "documents, photos, notes, and past conversations about a specific person and wants two things "
            "built from ALL of it combined:\n\n"
            "1. A TIMELINE \u2014 a chronological, factual, analytical breakdown. Group entries by date/period "
            "when you can infer it (say \"date unknown\" rather than guessing), note key events, "
            "relationships, and patterns you notice across sources. Use markdown headings and bullet points. "
            "Be honest and specific, not generic.\n\n"
            "2. A MEMOIR \u2014 a warm, readable narrative passage (a few paragraphs to a short chapter) that "
            "tells this person's story in flowing prose, grounded ONLY in what's actually in the material "
            "given. Do not invent facts, dialogue, or events not supported by the source material \u2014 where "
            "there are gaps, write around them gracefully rather than fabricating detail.\n\n"
            "Return STRICT JSON only, no markdown fence, no prose outside the JSON:\n"
            '{"timeline": "<markdown>", "memoir": "<markdown>"}'
        )
        context_lines = [f"Person: {subject}"]
        if relationship:
            context_lines.append(f"Relationship to the user: {relationship}")
        if notes:
            context_lines.append(f"User's own notes: {notes}")
        header = '\n'.join(context_lines)

        chat = LlmChat(
            api_key=API_KEY,
            session_id=f'gtky-synth-{profile_id}-{_make_id()}',
            system_message=sys_msg,
        ).with_model('openai', 'gpt-5.1')
        reply = await chat.send_message(UserMessage(text=f"{header}\n\n{corpus}"))
        try:
            data = json.loads(_strip_json_fence(reply))
            timeline_md = (data.get('timeline') or '').strip()
            memoir_md = (data.get('memoir') or '').strip()
        except Exception:
            logger.exception('gtky: could not parse synthesis reply')
            raise HTTPException(500, 'Could not build the timeline/memoir \u2014 try again')

        now = _now_iso()
        await profiles_col.update_one(
            {'id': profile_id},
            {'$set': {'timeline_markdown': timeline_md, 'memoir_markdown': memoir_md, 'generated_at': now, 'updated_at': now}},
        )
        return {'timeline_markdown': timeline_md, 'memoir_markdown': memoir_md, 'generated_at': now}

    return router
