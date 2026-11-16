"""Book Builder router — the Writing Studio's manuscript-assembly workspace.

Lets a user pull together separate things they've already written (journal
entries, fiction chapters, memoir pieces, articles) — or paste fresh text —
into ONE ordered manuscript, get AI help arranging/bridging/rewriting it,
illustrate any section (manually or automatically), and finally compile the
whole thing into the existing `picture_books` collection so the current
flip-through viewer + PDF export work completely unmodified.

Design note: each Book Builder "section" IS one eventual picture-book
"page" — illustrating happens per-section as the user builds the book, not
as a separate re-planning pass at the end. "Generate/Finalize Book" just
maps the ordered sections straight into a picture_books doc, illustrating
any still-missing pages as a last step.

  GET    /api/book-projects/sources              — candidate source conversations
  GET    /api/book-projects                       — list my book projects
  POST   /api/book-projects                       — create a new project
  GET    /api/book-projects/{id}                  — get one (incl. sections)
  PATCH  /api/book-projects/{id}                  — update title/style/auto_illustrate
  DELETE /api/book-projects/{id}
  POST   /api/book-projects/{id}/sections          — add a section (conv or freeform)
  PATCH  /api/book-projects/{id}/sections/{sid}    — edit text/title
  DELETE /api/book-projects/{id}/sections/{sid}
  POST   /api/book-projects/{id}/sections/reorder  — bulk reorder
  POST   /api/book-projects/{id}/sections/{sid}/illustrate — manual illustrate (async)
  POST   /api/book-projects/{id}/suggest-order     — AI suggests + applies a new order
  POST   /api/book-projects/{id}/write-transitions — AI inserts bridging sections
  POST   /api/book-projects/{id}/generate-book     — compile into a picture_books doc

"Rewrite this section on request" deliberately has NO new endpoint here — it
reuses the existing generic /api/studio/refine (kind='book_section'), then
the client PATCHes the section with the returned updated_canvas.

Code-quality note: this router used to be ONE ~480-line `build_router()`
function (cyclomatic complexity ~99). It's now split into focused
sub-router builders (images, project CRUD, sections, AI assist, finalize)
that each take only the collections/helpers they actually need, with
`build_router()` as a thin composer. Behavior/routes are unchanged.
"""
import asyncio
import base64
import json
import logging
import os
import uuid as _uuid
from datetime import datetime, timezone
from typing import Callable, List, Optional

import io

from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile, File
from pydantic import BaseModel, Field
from PIL import Image

from emergentintegrations.llm.chat import LlmChat, UserMessage
from llm_service import generate_image_openai, generate_image_gemini

logger = logging.getLogger('brightmind.bookbuilder')

DEFAULT_STYLE = 'warm, gentle storybook watercolor illustration, soft colors, simple friendly shapes'
_BG_TASKS: set = set()  # keep strong refs so asyncio doesn't GC running background tasks
# Caps concurrent image-gen calls across ALL auto-illustrate-on-add triggers.
# Without this, adding several sections back-to-back (e.g. importing 5+
# journal entries) fires that many parallel LLM image calls at once, which
# is exactly what made things feel "slow" / silently fail under load.
_ILLUSTRATE_SEM = asyncio.Semaphore(3)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _make_id() -> str:
    return str(_uuid.uuid4())


def _new_section(source_type: str, source_conversation_id: Optional[str], title: str, text: str, order: int) -> dict:
    return {
        'id': _make_id(),
        'order': order,
        'source_type': source_type,
        'source_conversation_id': source_conversation_id,
        'title': title or '',
        'text': text or '',
        'layout': 'image-top',  # image-top | image-left | image-bottom | full-bleed | text-only
        'illustration_status': 'none',  # none | generating | ready | failed
        'illustration_prompt': None,
        'image_data_uri': None,
        'image_url': None,
        'image_source': 'none',  # none | ai | upload — drives the small badge on the page
        'created_at': _now_iso(),
        'updated_at': _now_iso(),
    }


def _source_type_for(mode: Optional[str], genre: Optional[str]) -> str:
    if mode == 'journal':
        return 'journal'
    if mode == 'story':
        return genre or 'fiction'
    return 'freeform'


def _strip_json_fence(raw: str) -> str:
    raw = (raw or '').strip()
    if raw.startswith('```'):
        raw = raw.strip('`')
        if raw.lower().startswith('json'):
            raw = raw[4:].lstrip()
    return raw


async def _derive_illustration_prompt(text: str, style_hint: str, title: str = '') -> str:
    """One lightweight LLM call: turn a section's prose into a single concrete
    illustration prompt, in the book's chosen art style."""
    snippet = (text or title or '').strip()[:2500]
    if not snippet:
        return ''
    sys_msg = (
        "You write ONE concise, concrete image-generation prompt describing what to "
        "illustrate for the given passage of a book. Focus on a single vivid moment or "
        f"image, not a summary of the whole passage. Art style to use: \"{style_hint}\".\n"
        "Return ONLY the prompt text \u2014 no quotes, no preamble, no explanation."
    )
    chat = LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
        session_id=f'bookbuilder-illus-{_make_id()}',
        system_message=sys_msg,
    ).with_model('gemini', 'gemini-2.5-flash')
    reply = await chat.send_message(UserMessage(text=snippet))
    return (reply or '').strip().strip('"')


async def _gen_image(prompt: str, provider: str) -> Optional[str]:
    if not prompt:
        return None
    try:
        return await (generate_image_gemini(prompt) if provider == 'gemini' else generate_image_openai(prompt))
    except Exception:
        logger.exception('book builder image generation failed')
        return None


async def _get_owned(projects_col, project_id: str, user_id: str) -> dict:
    doc = await projects_col.find_one({'id': project_id, 'user_id': user_id})
    if not doc:
        raise HTTPException(404, 'Book project not found')
    return doc


def _section_or_404(proj: dict, section_id: str) -> dict:
    section = next((s for s in proj.get('sections', []) if s['id'] == section_id), None)
    if not section:
        raise HTTPException(404, 'Section not found')
    return section


# ---------------------------------------------------------------- Images --

def _build_image_router(images_col) -> APIRouter:
    """Public, unguessable-UUID image serving — this is what keeps
    project/book documents small (see `_store_image` in illustration
    helpers below: embedding base64 image data directly in the project/book
    document is what was silently breaking illustrations on any book past
    ~5 pages, by blowing past MongoDB's 16MB per-document limit)."""
    router = APIRouter()

    @router.get('/api/book-images/{image_id}')
    async def get_book_image(image_id: str):
        doc = await images_col.find_one({'id': image_id}, {'_id': 0, 'data': 1, 'content_type': 1})
        if not doc or not doc.get('data'):
            raise HTTPException(404, 'Image not found')
        try:
            raw = base64.b64decode(doc['data'])
        except Exception:
            raise HTTPException(404, 'Image not found')
        # AI-generated images are always PNG (legacy docs have no content_type);
        # user uploads are normalized to JPEG in _build_photos_router below.
        media_type = doc.get('content_type') or 'image/png'
        return Response(content=raw, media_type=media_type, headers={'Cache-Control': 'public, max-age=31536000, immutable'})

    return router


# ------------------------------------------------------- User photo uploads --

_MAX_PHOTO_DIM = 1600          # longest edge, px — keeps base64 docs small & pages snappy
_MAX_UPLOAD_BYTES = 12 * 1024 * 1024  # 12MB per file, pre-compression
_MAX_PHOTOS_PER_UPLOAD = 12


def _build_photos_router(get_current_user, projects_col, images_col) -> APIRouter:
    """The 'Photos' tray — lets a user upload their OWN photos (as opposed
    to AI-illustrating a page) and reuse them across any page in the book.
    Uploaded images are downscaled + re-encoded as JPEG server-side (via
    Pillow, already a dependency) so a project full of full-resolution phone
    photos never risks hitting Mongo's 16MB document cap, same rationale as
    the existing AI-image pipeline above."""
    router = APIRouter()

    @router.post('/api/book-projects/{project_id}/photos')
    async def upload_photos(project_id: str, files: List[UploadFile] = File(...), user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        tray = list(proj.get('photo_tray') or [])
        added = []
        for f in files[:_MAX_PHOTOS_PER_UPLOAD]:
            try:
                raw = await f.read()
                if not raw or len(raw) > _MAX_UPLOAD_BYTES:
                    continue
                img = Image.open(io.BytesIO(raw))
                img = img.convert('RGB')
                img.thumbnail((_MAX_PHOTO_DIM, _MAX_PHOTO_DIM))
                buf = io.BytesIO()
                img.save(buf, format='JPEG', quality=87)
                b64 = base64.b64encode(buf.getvalue()).decode()
            except Exception:
                continue  # unreadable/unsupported file (e.g. HEIC) — skip, don't fail the whole batch
            image_id = _make_id()
            now = _now_iso()
            await images_col.insert_one({
                'id': image_id, 'data': b64, 'content_type': 'image/jpeg',
                'source': 'upload', 'owner_user_id': user['id'], 'created_at': now,
            })
            entry = {'id': image_id, 'url': f'/api/book-images/{image_id}', 'filename': f.filename or '', 'created_at': now}
            tray.append(entry)
            added.append(entry)

        if not added:
            raise HTTPException(400, "Couldn't read any of those files — try JPG, PNG, or WEBP under 12MB")

        await projects_col.update_one({'id': project_id}, {'$set': {'photo_tray': tray, 'updated_at': _now_iso()}})
        return {'photo_tray': tray, 'added': added}

    @router.delete('/api/book-projects/{project_id}/photos/{photo_id}')
    async def remove_photo(project_id: str, photo_id: str, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        tray = [p for p in (proj.get('photo_tray') or []) if p['id'] != photo_id]
        await projects_col.update_one({'id': project_id}, {'$set': {'photo_tray': tray, 'updated_at': _now_iso()}})
        return {'photo_tray': tray}

    return router


# ----------------------------------------------------- Illustration helpers --

def _build_illustration_helpers(images_col, projects_col, picture_books_col):
    """Builds the shared illustration pipeline (image storage + background
    generation + concurrency-capped kickoff) used by BOTH the sections
    router (per-section illustrate) and the finalize router (fill any pages
    still missing an image when compiling the book). Returns the small set
    of callables each of those routers actually needs."""

    async def _store_image(img_b64: Optional[str]) -> Optional[str]:
        """Persist a generated image as its OWN small document and return a
        short `/api/book-images/{id}` URL (see `_build_image_router`)."""
        if not img_b64:
            return None
        image_id = _make_id()
        await images_col.insert_one({'id': image_id, 'data': img_b64, 'created_at': _now_iso()})
        return f'/api/book-images/{image_id}'

    async def _illustrate_section_bg(project_id: str, section_id: str, style_hint: str, provider: str, prompt_override: Optional[str] = None):
        try:
            async with _ILLUSTRATE_SEM:
                proj = await projects_col.find_one({'id': project_id})
                if not proj:
                    return
                section = next((s for s in proj.get('sections', []) if s['id'] == section_id), None)
                if not section:
                    return
                if prompt_override and prompt_override.strip():
                    prompt = prompt_override.strip()
                else:
                    prompt = await _derive_illustration_prompt(section.get('text', ''), style_hint, section.get('title', ''))
                img_b64 = await _gen_image(prompt, provider)
            image_url = await _store_image(img_b64)
            status = 'ready' if image_url else 'failed'
            await projects_col.update_one(
                {'id': project_id, 'sections.id': section_id},
                {'$set': {
                    'sections.$.illustration_prompt': prompt,
                    'sections.$.image_data_uri': None,
                    'sections.$.image_url': image_url,
                    'sections.$.illustration_status': status,
                    'sections.$.image_source': 'ai' if image_url else 'none',
                    'updated_at': _now_iso(),
                }},
            )
            # Keep any already-generated picture book in sync — a user regenerating
            # a page from inside the flip-through viewer hits this SAME code path
            # (via the book-project section id, which is always reused verbatim as
            # the picture_books page id), so without this the viewer would keep
            # showing the old/stale image until the whole book was regenerated.
            book_id = proj.get('linked_picture_book_id')
            if book_id:
                await picture_books_col.update_one(
                    {'id': book_id, 'pages.id': section_id},
                    {'$set': {
                        'pages.$.illustration_prompt': prompt,
                        'pages.$.image_data_uri': None,
                        'pages.$.image_url': image_url,
                        'pages.$.status': status,
                        'updated_at': _now_iso(),
                    }},
                )
        except Exception:
            logger.exception('book section illustration bg task failed for %s/%s', project_id, section_id)
            await projects_col.update_one(
                {'id': project_id, 'sections.id': section_id},
                {'$set': {'sections.$.illustration_status': 'failed', 'updated_at': _now_iso()}},
            )
            book_id_err = (await projects_col.find_one({'id': project_id}, {'_id': 0, 'linked_picture_book_id': 1}) or {}).get('linked_picture_book_id')
            if book_id_err:
                await picture_books_col.update_one(
                    {'id': book_id_err, 'pages.id': section_id},
                    {'$set': {'pages.$.status': 'failed', 'updated_at': _now_iso()}},
                )

    def _kick_off_illustration(project_id: str, section_id: str, style_hint: str, provider: str = 'gemini', prompt_override: Optional[str] = None):
        task = asyncio.create_task(_illustrate_section_bg(project_id, section_id, style_hint, provider, prompt_override))
        _BG_TASKS.add(task)
        task.add_done_callback(_BG_TASKS.discard)

    async def _finish_book_illustrations(book_id: str, missing_pages: List[dict], style_hint: str, provider: str):
        try:
            sem = asyncio.Semaphore(4)

            async def _fill(page):
                async with sem:
                    prompt = page.get('illustration_prompt') or await _derive_illustration_prompt(page.get('text', ''), style_hint)
                    img_b64 = await _gen_image(prompt, provider)
                    image_url = await _store_image(img_b64)
                    await picture_books_col.update_one(
                        {'id': book_id, 'pages.id': page['id']},
                        {'$set': {
                            'pages.$.illustration_prompt': prompt,
                            'pages.$.image_data_uri': None,
                            'pages.$.image_url': image_url,
                            'pages.$.status': 'ready' if image_url else 'failed',
                            'updated_at': _now_iso(),
                        }},
                    )
            await asyncio.gather(*[_fill(p) for p in missing_pages])
            await picture_books_col.update_one({'id': book_id}, {'$set': {'status': 'ready', 'updated_at': _now_iso()}})
        except Exception:
            logger.exception('book builder finalize failed for %s', book_id)
            await picture_books_col.update_one({'id': book_id}, {'$set': {'status': 'error', 'updated_at': _now_iso()}})

    return _kick_off_illustration, _finish_book_illustrations


# ---------------------------------------------------------------- CRUD --

def _build_project_crud_router(get_current_user, projects_col, convs_col, msgs_col) -> APIRouter:
    """Project-level CRUD: listing candidate sources + create/list/get/update/delete."""
    router = APIRouter()

    class CreateProjectReq(BaseModel):
        title: str = 'Untitled Book'

    @router.get('/api/book-projects/sources')
    async def list_sources(user=Depends(get_current_user)):
        """Existing Journal/Fiction/Memoir/Article conversations the user can
        pull into a book, each with a short preview of its written content."""
        convs = await convs_col.find(
            {'user_id': user['id'], 'mode': {'$in': ['journal', 'story']}},
            {'_id': 0, 'id': 1, 'title': 1, 'mode': 1, 'created_at': 1, 'updated_at': 1},
        ).sort('updated_at', -1).to_list(length=300)
        out = []
        for c in convs:
            msgs = await msgs_col.find(
                {'conversation_id': c['id'], 'role': 'assistant'}, {'_id': 0, 'text': 1},
            ).sort('created_at', 1).to_list(length=50)
            text = '\n\n'.join((m.get('text') or '') for m in msgs).strip()
            if not text:
                continue
            out.append({
                'conversation_id': c['id'],
                'title': c.get('title') or 'Untitled',
                'mode': c.get('mode'),
                'preview': text[:220],
                'word_count': len(text.split()),
                'updated_at': c.get('updated_at') or c.get('created_at'),
            })
        return out

    @router.get('/api/book-projects')
    async def list_projects(user=Depends(get_current_user)):
        docs = await projects_col.find({'user_id': user['id']}, {'_id': 0}).sort('updated_at', -1).to_list(length=200)
        for d in docs:
            d['sections_count'] = len(d.get('sections') or [])
            d.pop('sections', None)
        return docs

    @router.post('/api/book-projects')
    async def create_project(body: CreateProjectReq, user=Depends(get_current_user)):
        now = _now_iso()
        doc = {
            'id': _make_id(), 'user_id': user['id'], 'title': (body.title or 'Untitled Book').strip()[:120],
            'style_hint': DEFAULT_STYLE, 'auto_illustrate': True, 'sections': [],
            'cover_section_id': None, 'photo_tray': [],
            'linked_picture_book_id': None, 'created_at': now, 'updated_at': now,
        }
        await projects_col.insert_one(dict(doc))
        doc.pop('_id', None)
        return doc

    @router.get('/api/book-projects/{project_id}')
    async def get_project(project_id: str, user=Depends(get_current_user)):
        doc = await _get_owned(projects_col, project_id, user['id'])
        doc.pop('_id', None)
        doc['sections'] = sorted(doc.get('sections', []), key=lambda s: s.get('order', 0))
        doc.setdefault('photo_tray', [])
        return doc

    class UpdateProjectReq(BaseModel):
        title: Optional[str] = None
        style_hint: Optional[str] = None
        auto_illustrate: Optional[bool] = None
        cover_section_id: Optional[str] = None
        cover_blurb: Optional[str] = None

    @router.patch('/api/book-projects/{project_id}')
    async def update_project(project_id: str, body: UpdateProjectReq, user=Depends(get_current_user)):
        await _get_owned(projects_col, project_id, user['id'])
        patch = {k: v for k, v in body.dict(exclude_unset=True).items()}
        if patch:
            patch['updated_at'] = _now_iso()
            await projects_col.update_one({'id': project_id}, {'$set': patch})
        doc = await projects_col.find_one({'id': project_id}, {'_id': 0})
        return doc

    @router.delete('/api/book-projects/{project_id}')
    async def delete_project(project_id: str, user=Depends(get_current_user)):
        await projects_col.delete_one({'id': project_id, 'user_id': user['id']})
        return {'ok': True}

    return router


# ------------------------------------------------------------ Sections --

def _build_sections_router(get_current_user, projects_col, picture_books_col, convs_col, msgs_col,
                            kick_off_illustration: Callable) -> APIRouter:
    """Section-level operations: add/edit/delete/reorder + per-section
    illustrate (manual or auto-on-add) + a prompt-preview-only endpoint."""
    router = APIRouter()

    class AddSectionReq(BaseModel):
        source_type: Optional[str] = None  # 'journal'|'fiction'|'memoir'|'article'|'freeform'
        source_conversation_id: Optional[str] = None
        title: Optional[str] = None
        text: Optional[str] = None

    @router.post('/api/book-projects/{project_id}/sections')
    async def add_section(project_id: str, body: AddSectionReq, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        text = (body.text or '').strip()
        title = (body.title or '').strip()
        source_type = body.source_type or 'freeform'

        if body.source_conversation_id:
            conv = await convs_col.find_one({'id': body.source_conversation_id, 'user_id': user['id']})
            if not conv:
                raise HTTPException(404, 'Source conversation not found')
            if not body.source_type:
                source_type = _source_type_for(conv.get('mode'), None)
            msgs = await msgs_col.find(
                {'conversation_id': body.source_conversation_id, 'role': 'assistant'}, {'_id': 0, 'text': 1},
            ).sort('created_at', 1).to_list(length=200)
            imported = '\n\n'.join((m.get('text') or '') for m in msgs).strip()
            text = text or imported
            title = title or conv.get('title') or 'Untitled'

        if not text:
            raise HTTPException(400, 'Nothing to add \u2014 paste some text or pick a source with content')

        order = len(proj.get('sections') or [])
        section = _new_section(source_type, body.source_conversation_id, title, text, order)
        await projects_col.update_one(
            {'id': project_id}, {'$push': {'sections': section}, '$set': {'updated_at': _now_iso()}},
        )
        if proj.get('auto_illustrate', True):
            section['illustration_status'] = 'generating'
            await projects_col.update_one(
                {'id': project_id, 'sections.id': section['id']},
                {'$set': {'sections.$.illustration_status': 'generating'}},
            )
            kick_off_illustration(project_id, section['id'], proj.get('style_hint') or DEFAULT_STYLE)
        return section

    class UpdateSectionReq(BaseModel):
        text: Optional[str] = None
        title: Optional[str] = None
        layout: Optional[str] = None
        image_url: Optional[str] = None
        image_source: Optional[str] = None  # 'upload' when set alongside image_url from the Photos tray
        frame: Optional[dict] = None  # {'img': {x,y,w,h}|None, 'text': {x,y,w,h}} in percent of the page
        font_scale: Optional[float] = Field(None, ge=0.5, le=1.6)
        auto_font: bool = False  # True clears font_scale (auto fit)
        clear_frame: bool = False

    @router.patch('/api/book-projects/{project_id}/sections/{section_id}')
    async def update_section(project_id: str, section_id: str, body: UpdateSectionReq, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        _section_or_404(proj, section_id)
        patch = {}
        if body.text is not None:
            patch['sections.$.text'] = body.text
        if body.title is not None:
            patch['sections.$.title'] = body.title
        if body.layout is not None:
            if body.layout not in ('image-top', 'image-left', 'image-bottom', 'full-bleed', 'text-only'):
                raise HTTPException(400, 'Unknown layout')
            patch['sections.$.layout'] = body.layout
        if body.image_url is not None:
            if body.image_url and not body.image_url.startswith('/api/book-images/'):
                raise HTTPException(400, 'Invalid image reference')
            patch['sections.$.image_url'] = body.image_url or None
            patch['sections.$.illustration_status'] = 'ready' if body.image_url else 'none'
            patch['sections.$.image_source'] = body.image_source or ('upload' if body.image_url else 'none')
        if body.frame is not None:
            patch['sections.$.frame'] = _clean_frame(body.frame)
        if body.clear_frame:
            patch['sections.$.frame'] = None
        if body.font_scale is not None or body.auto_font:
            patch['sections.$.font_scale'] = None if body.auto_font else round(body.font_scale, 2)
        if not patch:
            raise HTTPException(400, 'Nothing to update')
        patch['sections.$.updated_at'] = _now_iso()
        await projects_col.update_one({'id': project_id, 'sections.id': section_id}, {'$set': patch})
        proj = await projects_col.find_one({'id': project_id}, {'_id': 0})
        return next((s for s in proj['sections'] if s['id'] == section_id), None)

    @router.delete('/api/book-projects/{project_id}/sections/{section_id}')
    async def delete_section(project_id: str, section_id: str, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        _section_or_404(proj, section_id)
        remaining = [s for s in proj.get('sections', []) if s['id'] != section_id]
        remaining.sort(key=lambda s: s.get('order', 0))
        for i, s in enumerate(remaining):
            s['order'] = i
        await projects_col.update_one({'id': project_id}, {'$set': {'sections': remaining, 'updated_at': _now_iso()}})
        return {'ok': True}

    class ReorderReq(BaseModel):
        order: List[str]

    @router.post('/api/book-projects/{project_id}/sections/reorder')
    async def reorder_sections(project_id: str, body: ReorderReq, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        by_id = {s['id']: s for s in proj.get('sections', [])}
        final: List[dict] = []
        for sid in body.order:
            if sid in by_id and sid not in [s['id'] for s in final]:
                final.append(by_id[sid])
        for sid, s in by_id.items():
            if s not in final:
                final.append(s)
        for i, s in enumerate(final):
            s['order'] = i
        await projects_col.update_one({'id': project_id}, {'$set': {'sections': final, 'updated_at': _now_iso()}})
        return {'sections': final}

    class IllustrateReq(BaseModel):
        provider: str = 'gemini'  # gpt-image-1 unavailable via LLM proxy (400) — default to the working provider
        prompt: Optional[str] = None  # user-supplied custom prompt — skips AI auto-derivation when set

    @router.post('/api/book-projects/{project_id}/sections/{section_id}/illustrate')
    async def illustrate_section(project_id: str, section_id: str, body: IllustrateReq, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        _section_or_404(proj, section_id)
        await projects_col.update_one(
            {'id': project_id, 'sections.id': section_id},
            {'$set': {'sections.$.illustration_status': 'generating', 'updated_at': _now_iso()}},
        )
        book_id = proj.get('linked_picture_book_id')
        if book_id:
            await picture_books_col.update_one(
                {'id': book_id, 'pages.id': section_id},
                {'$set': {'pages.$.status': 'generating', 'updated_at': _now_iso()}},
            )
        kick_off_illustration(project_id, section_id, proj.get('style_hint') or DEFAULT_STYLE, body.provider, body.prompt)
        return {'ok': True, 'status': 'generating'}

    @router.post('/api/book-projects/{project_id}/sections/{section_id}/suggest-prompt')
    async def suggest_illustration_prompt(project_id: str, section_id: str, user=Depends(get_current_user)):
        """One lightweight LLM call that returns a fresh AI-suggested illustration
        prompt for a section WITHOUT generating an image — lets the user preview
        and edit it before spending a generation call."""
        proj = await _get_owned(projects_col, project_id, user['id'])
        section = _section_or_404(proj, section_id)
        style_hint = proj.get('style_hint') or DEFAULT_STYLE
        prompt = await _derive_illustration_prompt(section.get('text', ''), style_hint, section.get('title', ''))
        return {'prompt': prompt}

    return router


# ------------------------------------------------- AI assist: order/bridge --

def _build_ai_assist_router(get_current_user, projects_col) -> APIRouter:
    """AI-assisted manuscript editing: suggest a better reading order, or
    write short bridging transitions between consecutive sections."""
    router = APIRouter()

    class BlurbReq(BaseModel):
        title: str = ''
        pages: List[str] = []

    @router.post('/api/book-blurb')
    async def draft_blurb(body: BlurbReq, user=Depends(get_current_user)):
        text = '\n\n'.join(p.strip() for p in body.pages if p and p.strip())[:6000]
        if not text:
            raise HTTPException(400, 'Add some pages with words first')
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
            session_id=f'bookbuilder-blurb-{_make_id()}',
            system_message=(
                "You write the back-cover blurb for a home-made book. 40-70 words, warm and inviting, "
                "in the book's own voice and tone, no spoilers of the ending, no quotes around it, no headings. "
                "Return ONLY the blurb text."
            ),
        ).with_model('gemini', 'gemini-2.5-flash')
        reply = await chat.send_message(UserMessage(text=f"Title: {body.title[:120]}\n\n{text}"))
        return {'blurb': (reply or '').strip().strip('"')[:600]}

    @router.post('/api/book-projects/{project_id}/suggest-order')
    async def suggest_order(project_id: str, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        sections = sorted(proj.get('sections', []), key=lambda s: s.get('order', 0))
        if len(sections) < 2:
            return {'sections': sections}
        listing = '\n'.join(
            f"{i + 1}. id={s['id']} | title={s.get('title') or '(untitled)'} | excerpt: {(s.get('text') or '')[:220]}"
            for i, s in enumerate(sections)
        )
        sys_msg = (
            "You are a book editor. Given a numbered list of manuscript sections (id, title, "
            "excerpt), decide the best reading order for the finished book \u2014 for narrative/"
            "logical flow, not necessarily the order given. If the sections read like diary/"
            "journal entries, chronological order is usually correct. Return STRICT JSON only, "
            "no prose, no markdown fence, using ALL ids given exactly once:\n"
            '{"order": ["<id>", "<id>", ...]}'
        )
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
            session_id=f'bookbuilder-order-{project_id}',
            system_message=sys_msg,
        ).with_model('gemini', 'gemini-2.5-flash')
        reply = await chat.send_message(UserMessage(text=listing))
        try:
            data = json.loads(_strip_json_fence(reply))
            valid_ids = {s['id'] for s in sections}
            new_order = [i for i in data.get('order', []) if i in valid_ids]
        except Exception:
            logger.exception('suggest_order: could not parse LLM reply')
            raise HTTPException(500, 'Could not parse a suggested order \u2014 try again')
        by_id = {s['id']: s for s in sections}
        final = [by_id[sid] for sid in new_order]
        for sid, s in by_id.items():
            if sid not in new_order:
                final.append(s)
        for i, s in enumerate(final):
            s['order'] = i
        await projects_col.update_one({'id': project_id}, {'$set': {'sections': final, 'updated_at': _now_iso()}})
        return {'sections': final}

    @router.post('/api/book-projects/{project_id}/write-transitions')
    async def write_transitions(project_id: str, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        sections = sorted(proj.get('sections', []), key=lambda s: s.get('order', 0))
        if len(sections) < 2:
            raise HTTPException(400, 'Add at least 2 sections before writing transitions')
        sys_msg = (
            "You are a book editor writing a SHORT connective transition passage (2-4 sentences) "
            "that bridges two consecutive sections of a manuscript so the book reads as one "
            "continuous piece. Match the voice and tone of the surrounding text exactly. Return "
            "ONLY the transition text \u2014 no preamble, no quotes, no headers."
        )
        new_sections: List[dict] = [sections[0]]
        for i in range(len(sections) - 1):
            a, b = sections[i], sections[i + 1]
            chat = LlmChat(
                api_key=os.environ.get('EMERGENT_LLM_KEY', ''),
                session_id=f'bookbuilder-transition-{project_id}-{i}-{_make_id()}',
                system_message=sys_msg,
            ).with_model('gemini', 'gemini-2.5-flash')
            prompt = (
                f"END of the previous section:\n{(a.get('text') or '')[-800:]}\n\n"
                f"START of the next section:\n{(b.get('text') or '')[:800]}\n\n"
                "Write the bridging transition now."
            )
            reply = await chat.send_message(UserMessage(text=prompt))
            transition_text = (reply or '').strip()
            if transition_text:
                new_sections.append(_new_section('transition', None, 'Transition', transition_text, 0))
            new_sections.append(b)
        for i, s in enumerate(new_sections):
            s['order'] = i
        await projects_col.update_one({'id': project_id}, {'$set': {'sections': new_sections, 'updated_at': _now_iso()}})
        return {'sections': new_sections}

    return router


# ---------------------------------------- Finalize: compile picture book --

def _build_finalize_router(get_current_user, projects_col, picture_books_col,
                            finish_book_illustrations: Callable) -> APIRouter:
    """Compiles the ordered sections into a `picture_books` doc (creating or
    updating the linked book), then fills any still-missing illustrations
    in the background."""
    router = APIRouter()

    class GenerateBookReq(BaseModel):
        provider: str = 'gemini'  # gpt-image-1 unavailable via LLM proxy (400) — default to the working provider

    @router.post('/api/book-projects/{project_id}/generate-book')
    async def generate_book(project_id: str, body: GenerateBookReq, user=Depends(get_current_user)):
        proj = await _get_owned(projects_col, project_id, user['id'])
        sections = sorted(proj.get('sections', []), key=lambda s: s.get('order', 0))
        if not sections:
            raise HTTPException(400, 'Add at least one section first')
        style_hint = proj.get('style_hint') or DEFAULT_STYLE
        now = _now_iso()

        pages = [{
            'id': s['id'],
            'title': s.get('title', ''),
            'text': s.get('text', ''),
            'layout': s.get('layout') or 'image-top',
            'illustration_prompt': s.get('illustration_prompt') or '',
            'image_data_uri': None,
            'image_url': s.get('image_url') or s.get('image_data_uri'),
            'status': s.get('illustration_status') or 'none',
            'order': s.get('order', i),
        } for i, s in enumerate(sections)]

        cover_id = proj.get('cover_section_id')
        if cover_id:
            cover_idx = next((i for i, p in enumerate(pages) if p['id'] == cover_id), None)
            if cover_idx is not None and cover_idx != 0:
                pages.insert(0, pages.pop(cover_idx))

        book_id = proj.get('linked_picture_book_id')
        existing_book = await picture_books_col.find_one({'id': book_id, 'user_id': user['id']}) if book_id else None
        if existing_book:
            await picture_books_col.update_one(
                {'id': book_id},
                {'$set': {'pages': pages, 'title': proj.get('title'), 'style_hint': style_hint,
                          'status': 'generating', 'updated_at': now}},
            )
        else:
            book_id = _make_id()
            await picture_books_col.insert_one({
                'id': book_id, 'user_id': user['id'], 'conversation_id': None,
                'book_project_id': project_id,
                'title': proj.get('title') or 'My Book', 'style_hint': style_hint,
                'status': 'generating', 'pages': pages, 'created_at': now, 'updated_at': now,
            })
            await projects_col.update_one({'id': project_id}, {'$set': {'linked_picture_book_id': book_id, 'updated_at': now}})

        # Auto-fill any pages still missing an illustration as part of finalizing.
        missing = [p for p in pages if not p.get('image_url')]
        if missing:
            task = asyncio.create_task(finish_book_illustrations(book_id, missing, style_hint, body.provider))
            _BG_TASKS.add(task)
            task.add_done_callback(_BG_TASKS.discard)
        else:
            await picture_books_col.update_one({'id': book_id}, {'$set': {'status': 'ready', 'updated_at': _now_iso()}})

        book = await picture_books_col.find_one({'id': book_id}, {'_id': 0})
        return book

    return router


def build_router(get_current_user, db) -> APIRouter:
    """Thin composer: wires up the shared collections + illustration
    helpers once, then aggregates each focused sub-router. All original
    routes/behavior are preserved exactly — only the internal organization
    changed (see module docstring)."""
    projects_col = db.book_projects
    picture_books_col = db.picture_books
    convs_col = db.conversations
    msgs_col = db.messages
    images_col = db.book_images  # separate collection: keeps project/book docs small (Mongo's 16MB doc cap)

    kick_off_illustration, finish_book_illustrations = _build_illustration_helpers(
        images_col, projects_col, picture_books_col,
    )

    router = APIRouter()
    router.include_router(_build_image_router(images_col))
    router.include_router(_build_photos_router(get_current_user, projects_col, images_col))
    router.include_router(_build_project_crud_router(get_current_user, projects_col, convs_col, msgs_col))
    router.include_router(_build_sections_router(
        get_current_user, projects_col, picture_books_col, convs_col, msgs_col, kick_off_illustration,
    ))
    router.include_router(_build_ai_assist_router(get_current_user, projects_col))
    router.include_router(_build_finalize_router(
        get_current_user, projects_col, picture_books_col, finish_book_illustrations,
    ))
    return router


def _clean_frame(frame: dict) -> dict:
    """Keep only valid percent boxes for the page layout editor."""
    def box(r):
        if not isinstance(r, dict):
            return None
        try:
            x, y, w, h = (max(0.0, min(100.0, float(r[k]))) for k in ('x', 'y', 'w', 'h'))
        except (KeyError, TypeError, ValueError):
            raise HTTPException(400, 'Invalid page layout')
        return {'x': x, 'y': y, 'w': max(5.0, min(w, 100 - x)), 'h': max(5.0, min(h, 100 - y))}
    text = box(frame.get('text'))
    if not text:
        raise HTTPException(400, 'Invalid page layout')
    return {'img': box(frame.get('img')), 'text': text}
