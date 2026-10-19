"""Face Analysis Studio router — Deep Face Report (Phase 1).

Unlike the original on-device-only version, this studio now runs a real
multi-photo AI vision read, per explicit user request: the visitor
knowingly shares up to 5 photos (front, smiling, left profile, right
profile, chin-down) and gets back a structured "Deep Report" covering the
full test catalogue in `face_catalogue_data.py` (18 zones, 226 tests).

Guardrails (see DEEP_REPORT_SYSTEM below) — enforced in the system prompt:
  - Entertainment / self-improvement framing — never a medical,
    dermatological, or psychological diagnosis.
  - Never guesses or states age, race, or ethnicity.
  - Never produces a ranked "attractiveness score" or leaderboard-style verdict.
  - Warm, constructive phrasing — positives first, "growth areas" framed gently.
  - Photos are NEVER persisted — only the generated report is saved.

Endpoints:
  GET    /api/face-analysis/catalogue   — the 18-zone / 226-test catalogue (for UI)
  POST   /api/face-analysis/deep-interpret — generate + save a Deep Report from photos
  GET    /api/face-analysis/profile     — fetch the user's last saved Deep Report
  DELETE /api/face-analysis/profile     — delete the saved report (privacy)
"""
import json
import logging
import re
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

from llm_common import API_KEY, resolve_model
from face_catalogue_data import ZONES, catalogue_summary, total_test_count, full_catalogue_payload

logger = logging.getLogger('brightmind.face_analysis')

# ── Photo slots the capture wizard collects ─────────────────────────────────
SLOTS = [
    {"key": "front", "label": "Straight-on", "required": True,
     "hint": "Face the camera directly, relaxed expression, good even light."},
    {"key": "smile", "label": "Smiling", "required": False,
     "hint": "A natural, full smile facing the camera."},
    {"key": "left", "label": "Left profile", "required": False,
     "hint": "Turn so the camera sees the left side of your face."},
    {"key": "right", "label": "Right profile", "required": False,
     "hint": "Turn so the camera sees the right side of your face."},
    {"key": "down", "label": "Chin down", "required": False,
     "hint": "Tilt your chin down slightly, eyes still toward the camera."},
]
SLOT_LABELS = {s["key"]: s["label"] for s in SLOTS}

DEEP_REPORT_SYSTEM = (
    "You are BrightMind's Face Analysis engine, producing a deep, structured 'Face Report' "
    "from photos the user has knowingly and directly shared with you for this exact feature. "
    "This is different from BrightMind's other playful studios — here the user explicitly asked "
    "for a full, specific facial-feature breakdown across a large test catalogue, and has already "
    "consented (18+, entertainment/self-improvement purpose only).\n\n"
    "STRICT RULES — never violate these:\n"
    "1. This is an entertainment / self-improvement style aesthetic report — NEVER a medical, "
    "dermatological, or psychological diagnosis. Do not claim any health condition or risk; you may "
    "describe visible skin texture/tone observations, but always as cosmetic/aesthetic observations, "
    "not clinical ones.\n"
    "2. Never guess or state age, race, or ethnicity.\n"
    "3. NEVER produce a ranked 'attractiveness score', beauty ranking, or comparison to other people. "
    "Scores (0-100) you provide for 'measured' tests represent how a trait compares to a neutral, "
    "balanced baseline for THAT TRAIT ONLY (e.g. symmetry, proportion) — never an overall looks score.\n"
    "4. Tone: warm, specific, and constructive. Lead with what's working. Frame anything that could "
    "read as a flaw as a gentle, matter-of-fact, actionable observation — never mocking, never harsh.\n"
    "5. Ground every finding in what is actually visible in the provided photos. If a relevant angle "
    "wasn't provided, give your best available read from what you do have and keep that finding brief "
    "and generic rather than fabricating detail you can't see.\n"
    "6. For EVERY test, give TWO short pieces, each ~6-16 words, not paragraphs — this stays a scannable "
    "report, not an essay: 'finding' (what you actually observed) and 'meaning' (one plain-language "
    "sentence on what that specific observation means for THIS person — e.g. not just 'jaw is narrower "
    "than average' but 'this is part of why your face reads as heart-shaped rather than square'). Every "
    "single test gets both, even quick ones.\n"
    "7. Respond with STRICT JSON ONLY — no markdown fences, no commentary before or after the JSON."
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _strip_data_url(s: str) -> str:
    if not s:
        return s
    m = re.match(r'^data:[^;]+;base64,(.+)$', s, re.DOTALL)
    return m.group(1) if m else s


class DeepInterpretBody(BaseModel):
    images: dict = Field(default_factory=dict)  # {slot_key: base64_or_dataurl}


def _build_catalogue_prompt_block() -> str:
    lines = []
    for zone in ZONES:
        lines.append(f"\n### Zone: {zone['label']} (key: {zone['key']})")
        for name, desc, tag in zone['tests']:
            lines.append(f"- [{tag}] {name} — {desc}")
    return '\n'.join(lines)


def _response_schema_hint() -> str:
    return (
        "Return STRICT JSON matching exactly this shape (fill in real content, keep every zone "
        "key and every test name EXACTLY as given below, do not skip any, do not invent new ones):\n\n"
        "{\n"
        '  "summary": "3-4 warm, specific sentences giving the overall headline read of this face",\n'
        '  "highlights": {\n'
        '    "strengths": ["short phrase", "short phrase", "short phrase"],\n'
        '    "growth_areas": ["short gentle phrase", "short gentle phrase", "short gentle phrase"]\n'
        "  },\n"
        '  "zones": [\n'
        "    {\n"
        '      "key": "<zone key exactly as given>",\n'
        '      "tests": [\n'
        '        {"name": "<test name exactly as given>", "finding": "short finding phrase (what was observed)", '
        '"meaning": "short plain-language phrase: what this specifically means for this person", '
        '"score": <0-100 integer if the test tag is measured, else null>}\n'
        "      ]\n"
        "    }\n"
        "  ]\n"
        "}"
    )


def _clean_json(raw: str) -> str:
    cleaned = (raw or '').strip()
    if cleaned.startswith('```'):
        cleaned = cleaned.strip('`')
        if cleaned.lower().startswith('json'):
            cleaned = cleaned[4:]
    # If the model wrapped the JSON with stray prose, grab the outermost braces.
    start = cleaned.find('{')
    end = cleaned.rfind('}')
    if start != -1 and end != -1 and end > start:
        cleaned = cleaned[start:end + 1]
    return cleaned.strip()


async def run_deep_analysis(session_id: str, images: dict, model_key: Optional[str] = None) -> dict:
    """images: {slot_key: base64 (no data: prefix)} with at least 'front' present."""
    provider, model = resolve_model(model_key, 'gemini-2.5-flash')
    chat = LlmChat(api_key=API_KEY, session_id=session_id,
                    system_message=DEEP_REPORT_SYSTEM).with_model(provider, model)

    provided_labels = [SLOT_LABELS.get(k, k) for k in images.keys()]
    file_contents = [ImageContent(b64) for b64 in images.values() if b64]

    prompt = (
        f"Photos provided (in this order): {', '.join(provided_labels)}.\n\n"
        "Analyze these photos against the FULL test catalogue below (18 zones, "
        f"{total_test_count()} tests total). Cover every single test listed — do not skip any.\n"
        + _build_catalogue_prompt_block()
        + "\n\n" + _response_schema_hint()
    )

    msg = UserMessage(text=prompt, file_contents=file_contents)
    raw = await chat.send_message(msg)

    cleaned = _clean_json(raw)
    try:
        parsed = json.loads(cleaned)
    except Exception:
        logger.warning('face deep-interpret: JSON parse failed, falling back to raw text (%d chars)', len(raw or ''))
        parsed = {
            'summary': (raw or '').strip()[:4000],
            'highlights': {'strengths': [], 'growth_areas': []},
            'zones': [],
            'parse_error': True,
        }
    return parsed


MAKEUP_GUIDE_SYSTEM = (
    "You are BrightMind's Makeup & Color Workspace — a warm, practical color-matching AND feature-styling "
    "consultant. You are given several Deep Face Report zone findings (already generated from the user's own "
    "photos: Skin, Color Palette, Eyes, Eyebrows, Nose, Lips, Cheeks, Jaw, Chin, Hair, Style & Grooming, "
    "General) and turn them into a concrete, actionable guide covering their actual coloring AND what to "
    "practically DO with their specific measured features.\n\n"
    "RULES:\n"
    "1. Entertainment/self-improvement framing — never medical advice.\n"
    "2. NEVER guess or state age, race, or ethnicity. Describe color only (hue/warmth/depth), never a "
    "demographic category.\n"
    "3. NEVER compare the person to a named real person (no celebrities, no public figures). Use only "
    "descriptive comparisons — e.g. 'a warm beige with golden undertones', 'a deep espresso brown with "
    "warm red glints' — never a person's name.\n"
    "4. Be concrete and specific: real color family names (e.g. 'warm terracotta', 'cool berry'), not vague "
    "adjectives alone.\n"
    "5. For EVERY color you name, also give a realistic, representative 6-digit hex code for that exact "
    "color family (e.g. 'warm terracotta' -> '#C2664E') so the UI can render an actual swatch. Hex must be "
    "a real CSS hex string starting with '#', 6 hex digits, matching the named color as closely as possible.\n"
    "6. Warm, constructive tone — this is a styling guide, not a critique.\n"
    "7. For 'practical_ratios' and 'diagram_markers': translate RAW measured scores/findings into plain, "
    "everyday-language ACTIONS (e.g. a narrower-than-average jaw score -> 'add soft contour along the jaw "
    "edge and keep hair with volume near the jawline to balance it'; a shorter brow-to-eye gap -> 'keep brows "
    "slightly higher-arched and avoid a flat, straight shape'). Never restate the raw number — always say what "
    "to DO about it. 'diagram_markers' are GENERIC styling placements for a generic face diagram (always fill "
    "these in, as a fallback). For EACH 'practical_ratios' entry, ALSO fill in 'meaning': one short, plain-"
    "language sentence explaining what that specific measurement actually indicates about THIS person's face "
    "(e.g. 'Your jaw is narrower relative to your cheekbones than average, which is part of why your face "
    "reads as heart-shaped rather than square') — understanding FIRST, action second.\n"
    "7b. If an actual photo of the person is attached to this message, ALSO fill in 'photo_markers': 5-8 pins "
    "placed at the real, approximate (x, y) location IN THAT PHOTO (x/y as percentages, 0-100, of the photo's "
    "width/height, where 0,0 is the top-left corner) for the most useful makeup placements (brows, eyes, "
    "cheeks/contour, lips, jaw/contour) — each with a specific tip for exactly where on THEIR face to apply "
    "it, based on what you can actually see in the photo (their real proportions, not a generic face). If no "
    "photo is attached, return an empty list for 'photo_markers'.\n"
    "8. 'hairstyle_examples' must be purely descriptive, generic hairstyle concepts (e.g. 'a soft curtain fringe "
    "with face-framing layers') — never a named real person, never a brand.\n"
    "9. STRICT JSON ONLY, no markdown fences, no commentary, matching exactly this shape:\n"
    "{\n"
    '  "color_profile": {\n'
    '    "skin": {"name": "named shade, e.g. Neutral-warm light olive", "hex": "#RRGGBB", '
    '"comparison": "one short descriptive comparison, no named people"},\n'
    '    "eyes": {"name": "...", "hex": "#RRGGBB", "comparison": "..."},\n'
    '    "hair": {"name": "...", "hex": "#RRGGBB", "comparison": "..."},\n'
    '    "eyebrows": {"name": "...", "hex": "#RRGGBB", "comparison": "..."}\n'
    "  },\n"
    '  "foundation_undertone": "one short sentence naming the undertone + what to look for on a label",\n'
    '  "foundation_shade_tip": "1-2 sentences: concretely how to pick a foundation shade/finish for this skin tone",\n'
    '  "concealer_tip": "1-2 sentences: what concealer shade/tone corrects this person\'s under-eye/blemish needs",\n'
    '  "blush_bronzer_tip": "1-2 sentences: which blush/bronzer tone and placement suits this undertone",\n'
    '  "hair_color_guidance": {\n'
    '    "highlights_lowlights": "1-2 sentences: which highlight/lowlight tones look natural against this hair color",\n'
    '    "easy_fashion_colors": "1-2 sentences: which fashion hair colors are easiest to maintain against this base"\n'
    "  },\n"
    '  "best_colors": {\n'
    '    "eyeshadow": [{"name": "short color name", "hex": "#RRGGBB"}, {"name": "...", "hex": "#RRGGBB"}, '
    '{"name": "...", "hex": "#RRGGBB"}],\n'
    '    "lipstick": [{"name": "short color name", "hex": "#RRGGBB"}, {"name": "...", "hex": "#RRGGBB"}, '
    '{"name": "...", "hex": "#RRGGBB"}],\n'
    '    "blush": [{"name": "short color name", "hex": "#RRGGBB"}, {"name": "...", "hex": "#RRGGBB"}]\n'
    "  },\n"
    '  "metals": {"best": "gold | silver | rose gold (pick the strongest)", "note": "one short reason"},\n'
    '  "colors_to_avoid": [{"name": "short color name", "hex": "#RRGGBB"}, {"name": "...", "hex": "#RRGGBB"}],\n'
    '  "signature_look": "2-3 sentences describing one go-to everyday look tailored to this person",\n'
    '  "notes": "1-2 extra practical tips",\n'
    '  "practical_ratios": [\n'
    '    {"zone": "short zone label e.g. Jaw", "test": "the measured test name", "score": <0-100 int or null>, '
    '"meaning": "1 short sentence: what this specific measurement indicates about their face, plain language", '
    '"tip": "one plain-language SENTENCE translating this specific measurement into a concrete styling action"}\n'
    "    // pick the 6 MOST STYLING-RELEVANT measured tests across eyebrows/eyes/nose/lips/cheeks/jaw/chin/"
    "general — mix strengths and growth areas\n"
    "  ],\n"
    '  "top_makeup_focuses": ["short focus phrase 1", "short focus phrase 2", "short focus phrase 3"],\n'
    '  "top_hair_focuses": ["short focus phrase 1", "short focus phrase 2", "short focus phrase 3"],\n'
    '  "diagram_markers": {\n'
    '    "brows": "one short sentence: where/how to shape or fill brows on a generic face diagram",\n'
    '    "eyes": "one short sentence: where to place eyeshadow/liner emphasis",\n'
    '    "cheeks": "one short sentence: where to place blush/contour",\n'
    '    "lips": "one short sentence: how to line/fill lips",\n'
    '    "jaw": "one short sentence: where to contour or how hair should frame the jaw"\n'
    "  },\n"
    '  "photo_markers": [\n'
    '    {"label": "short label e.g. Cheekbones", "x": <0-100 float, % from left edge of the attached photo>, '
    '"y": <0-100 float, % from top edge of the attached photo>, '
    '"tip": "specific placement instruction for exactly this spot on THEIR photo"}\n'
    "    // ONLY if a photo was attached to this message — 5-8 pins at the REAL locations in that photo. "
    "Empty list if no photo was attached.\n"
    "  ],\n"
    '  "hairstyle_examples": [\n'
    '    {"name": "short generic style name", "description": "1 sentence on why it suits this face/hair, no real names"},\n'
    '    {"name": "...", "description": "..."},\n'
    '    {"name": "...", "description": "..."}\n'
    "  ]\n"
    "}"
)

_HEX_RE = re.compile(r'^#(?:[0-9a-fA-F]{6})$')


def _normalize_swatch_list(items) -> list:
    """Coerce a 'colors' entry into a clean [{name, hex}] list. Tolerates the
    model returning plain strings (older cached guides, or an occasional
    malformed response) by keeping the name and setting hex to None rather
    than dropping the entry — the UI falls back to a plain chip when hex is
    missing."""
    out = []
    for it in (items or []):
        if isinstance(it, dict):
            name = (it.get('name') or '').strip()
            hex_val = (it.get('hex') or '').strip()
            if not name:
                continue
            out.append({'name': name, 'hex': hex_val if _HEX_RE.match(hex_val) else None})
        elif isinstance(it, str) and it.strip():
            out.append({'name': it.strip(), 'hex': None})
    return out


def _normalize_swatch(it) -> Optional[dict]:
    """Single-swatch version of _normalize_swatch_list, for color_profile entries."""
    if isinstance(it, dict):
        name = (it.get('name') or '').strip()
        if not name:
            return None
        hex_val = (it.get('hex') or '').strip()
        return {
            'name': name,
            'hex': hex_val if _HEX_RE.match(hex_val) else None,
            'comparison': (it.get('comparison') or '').strip() or None,
        }
    if isinstance(it, str) and it.strip():
        return {'name': it.strip(), 'hex': None, 'comparison': None}
    return None


def _normalize_string_list(items, limit: int = 3) -> list:
    out = []
    for it in (items or []):
        if isinstance(it, str) and it.strip():
            out.append(it.strip())
    return out[:limit]


def _normalize_practical_ratios(items) -> list:
    out = []
    for it in (items or []):
        if not isinstance(it, dict):
            continue
        tip = (it.get('tip') or '').strip()
        if not tip:
            continue
        score = it.get('score')
        try:
            score = int(score) if score is not None else None
        except (TypeError, ValueError):
            score = None
        out.append({
            'zone': (it.get('zone') or '').strip() or None,
            'test': (it.get('test') or '').strip() or None,
            'score': score,
            'meaning': (it.get('meaning') or '').strip() or None,
            'tip': tip,
        })
    return out[:8]


def _normalize_diagram_markers(markers) -> dict:
    markers = markers or {}
    out = {}
    for key in ('brows', 'eyes', 'cheeks', 'lips', 'jaw'):
        val = (markers.get(key) or '').strip() if isinstance(markers, dict) else ''
        out[key] = val or None
    return out


def _coerce_pct(v) -> Optional[float]:
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    if v != v:  # NaN
        return None
    return max(0.0, min(100.0, v))


def _normalize_photo_markers(items) -> list:
    """Validates AI-estimated pin positions on the user's OWN uploaded photo
    (x/y as percentages of the photo's width/height). Drops anything that
    doesn't have a usable position + tip, so a malformed entry never renders
    a stray pin in a random spot."""
    out = []
    for it in (items or []):
        if not isinstance(it, dict):
            continue
        tip = (it.get('tip') or '').strip()
        x = _coerce_pct(it.get('x'))
        y = _coerce_pct(it.get('y'))
        if not tip or x is None or y is None:
            continue
        out.append({
            'label': (it.get('label') or '').strip() or 'Tip',
            'x': round(x, 1),
            'y': round(y, 1),
            'tip': tip,
        })
    return out[:8]


def _normalize_hairstyle_examples(items) -> list:
    out = []
    for it in (items or []):
        if isinstance(it, dict):
            name = (it.get('name') or '').strip()
            desc = (it.get('description') or '').strip()
            if name and desc:
                out.append({'name': name, 'description': desc})
    return out[:4]


def _normalize_makeup_guide(guide: dict) -> dict:
    if not isinstance(guide, dict):
        return guide
    best = guide.get('best_colors') or {}
    guide['best_colors'] = {
        'eyeshadow': _normalize_swatch_list(best.get('eyeshadow')),
        'lipstick': _normalize_swatch_list(best.get('lipstick')),
        'blush': _normalize_swatch_list(best.get('blush')),
    }
    guide['colors_to_avoid'] = _normalize_swatch_list(guide.get('colors_to_avoid'))
    profile = guide.get('color_profile') or {}
    guide['color_profile'] = {
        'skin': _normalize_swatch(profile.get('skin')),
        'eyes': _normalize_swatch(profile.get('eyes')),
        'hair': _normalize_swatch(profile.get('hair')),
        'eyebrows': _normalize_swatch(profile.get('eyebrows')),
    }
    hcg = guide.get('hair_color_guidance') or {}
    guide['hair_color_guidance'] = {
        'highlights_lowlights': (hcg.get('highlights_lowlights') or '').strip() or None,
        'easy_fashion_colors': (hcg.get('easy_fashion_colors') or '').strip() or None,
    }
    guide['practical_ratios'] = _normalize_practical_ratios(guide.get('practical_ratios'))
    guide['top_makeup_focuses'] = _normalize_string_list(guide.get('top_makeup_focuses'))
    guide['top_hair_focuses'] = _normalize_string_list(guide.get('top_hair_focuses'))
    guide['diagram_markers'] = _normalize_diagram_markers(guide.get('diagram_markers'))
    guide['photo_markers'] = _normalize_photo_markers(guide.get('photo_markers'))
    guide['hairstyle_examples'] = _normalize_hairstyle_examples(guide.get('hairstyle_examples'))
    return guide


def _zone_tests_text(zones: list, key: str) -> str:
    for z in zones or []:
        if z.get('key') == key:
            lines = [f"- {t.get('name')}: {t.get('finding')}" for t in (z.get('tests') or [])]
            return '\n'.join(lines)
    return '(not available)'


PRACTICAL_ZONE_KEYS = ['general', 'eyebrows', 'eyes', 'nose', 'lips', 'cheeks', 'jaw', 'chin', 'hair']


async def run_makeup_guide(session_id: str, report_doc: dict, model_key: Optional[str] = None,
                            front_photo_b64: Optional[str] = None) -> dict:
    provider, model = resolve_model(model_key, 'gpt-5.1')
    chat = LlmChat(api_key=API_KEY, session_id=session_id,
                    system_message=MAKEUP_GUIDE_SYSTEM).with_model(provider, model)

    zones = report_doc.get('zones') or []
    highlights = report_doc.get('highlights') or {}
    zone_label = {'general': 'General', 'eyebrows': 'Eyebrows', 'eyes': 'Eyes', 'nose': 'Nose',
                  'lips': 'Lips', 'cheeks': 'Cheeks', 'jaw': 'Jaw', 'chin': 'Chin', 'hair': 'Hair'}
    practical_block = '\n\n'.join(
        f"{zone_label.get(k, k)} zone findings (with scores):\n" + _zone_tests_text(zones, k)
        for k in PRACTICAL_ZONE_KEYS
    )
    photo_note = (
        "\n\nA real photo of this person is attached below — use it to fill in 'photo_markers' with "
        "their REAL approximate feature locations (not a generic face)."
        if front_photo_b64 else
        "\n\nNo photo is attached this time — return an empty list for 'photo_markers'."
    )
    prompt = (
        "Color Palette zone findings:\n" + _zone_tests_text(zones, 'color_palette') + "\n\n"
        "Style & Grooming zone findings:\n" + _zone_tests_text(zones, 'style_grooming') + "\n\n"
        + practical_block + "\n\n"
        "Overall report summary: " + (report_doc.get('summary') or '(none)') + "\n"
        "Strengths noted: " + ', '.join(highlights.get('strengths') or []) + "\n"
        "Growth areas noted: " + ', '.join(highlights.get('growth_areas') or []) + "\n"
        + photo_note + "\n\n"
        "Produce the Makeup & Color guide now, including practical_ratios (with 'meaning' + 'tip' for "
        "each), top_makeup_focuses, top_hair_focuses, diagram_markers, photo_markers, and "
        "hairstyle_examples as specified."
    )
    file_contents = [ImageContent(front_photo_b64)] if front_photo_b64 else None
    raw = await chat.send_message(UserMessage(text=prompt, file_contents=file_contents))
    cleaned = _clean_json(raw)
    try:
        parsed = json.loads(cleaned)
    except Exception:
        logger.warning('makeup-guide: JSON parse failed (%d chars)', len(raw or ''))
        return {'parse_error': True, 'notes': (raw or '').strip()[:2000]}
    return _normalize_makeup_guide(parsed)


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.face_analysis

    @router.get('/api/face-analysis/catalogue')
    async def get_catalogue():
        return {
            'slots': SLOTS,
            'zones_summary': catalogue_summary(),
            'total_tests': total_test_count(),
            'catalogue': full_catalogue_payload(),
        }

    @router.post('/api/face-analysis/deep-interpret')
    async def deep_interpret(body: DeepInterpretBody, user=Depends(get_current_user)):
        front_raw = (body.images or {}).get('front')  # original data URL (kept for display/re-use)
        images = {k: _strip_data_url(v) for k, v in (body.images or {}).items() if v}
        if not images.get('front'):
            raise HTTPException(400, 'A straight-on front photo is required to run a Deep Report')
        if len(images) > 5:
            images = dict(list(images.items())[:5])

        try:
            parsed = await run_deep_analysis(f"{user['id']}:face_analysis_deep", images)
        except Exception as e:
            logger.exception('face deep analysis failed')
            raise HTTPException(500, f'Deep Report failed: {e}')

        # Keep the front photo (only) so the Beauty Summary's "where to apply"
        # diagram can be pinned to the user's ACTUAL face instead of a
        # generic illustration. Size-capped so a single oversized upload
        # can never bloat the document; falls back to the generic diagram
        # if skipped. Deleting the report (below) deletes this too.
        front_photo = front_raw if front_raw and len(front_raw) < 6_000_000 else None

        doc = {
            'user_id': user['id'],
            'angles_provided': list(images.keys()),
            'summary': parsed.get('summary') or '',
            'highlights': parsed.get('highlights') or {'strengths': [], 'growth_areas': []},
            'zones': parsed.get('zones') or [],
            'parse_error': bool(parsed.get('parse_error')),
            'total_tests': total_test_count(),
            'front_photo': front_photo,
            'updated_at': _now_iso(),
        }
        await col.update_one({'user_id': user['id']}, {'$set': doc}, upsert=True)
        doc.pop('user_id', None)
        return doc

    @router.get('/api/face-analysis/profile')
    async def get_profile(user=Depends(get_current_user)):
        doc = await col.find_one({'user_id': user['id']}, {'_id': 0, 'user_id': 0})
        if not doc:
            return {'summary': None, 'zones': [], 'highlights': None, 'updated_at': None}
        return doc

    @router.post('/api/face-analysis/makeup-guide')
    async def makeup_guide(user=Depends(get_current_user)):
        doc = await col.find_one({'user_id': user['id']}, {'_id': 0})
        if not doc or not doc.get('zones'):
            raise HTTPException(400, 'Run your Deep Report first — the Makeup & Color Workspace is built from it.')
        front_photo_b64 = _strip_data_url(doc.get('front_photo') or '') or None
        try:
            guide = await run_makeup_guide(f"{user['id']}:face_analysis_makeup", doc, front_photo_b64=front_photo_b64)
        except Exception as e:
            logger.exception('makeup guide generation failed')
            raise HTTPException(500, f'Makeup & Color guide failed: {e}')
        await col.update_one(
            {'user_id': user['id']},
            {'$set': {'makeup_guide': guide, 'makeup_guide_updated_at': _now_iso()}},
        )
        return {'makeup_guide': guide, 'makeup_guide_updated_at': _now_iso()}

    @router.delete('/api/face-analysis/profile')
    async def delete_profile(user=Depends(get_current_user)):
        await col.delete_one({'user_id': user['id']})
        return {'ok': True}

    @router.delete('/api/face-analysis/photo')
    async def delete_photo(user=Depends(get_current_user)):
        """Removes just the stored front photo (used for the actual-photo
        makeup diagram), keeping the rest of the Deep Report + guide intact.
        The photo diagram falls back to the generic illustration afterward."""
        await col.update_one({'user_id': user['id']}, {'$set': {'front_photo': None}})
        return {'ok': True}

    return router
