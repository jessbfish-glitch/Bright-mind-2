"""Face Analysis Studio router.

On-device face-landmark scan → the server only ever receives anonymized
geometric ratios (symmetry %, proportion ratios, a playful face-shape
estimate) computed in the visitor's own browser — never a photo or any
pixel data. The server turns those ratios into a fun, lighthearted,
ENTERTAINMENT-ONLY "Face Insights" reading via Gemini (Emergent LLM key).

Guardrails (see FACE_ANALYSIS_SYSTEM below) — enforced in the system prompt:
  - Never a medical / dermatological / psychological diagnosis.
  - Never guesses or comments on age, race, ethnicity, or gender.
  - Never scores or ranks attractiveness / beauty.
  - Always closes with a "just for fun" disclaimer.

Endpoints:
  POST   /api/face-analysis/interpret  — generate + save a reading from metrics
  GET    /api/face-analysis/profile    — fetch the user's last saved reading
  DELETE /api/face-analysis/profile    — delete the saved reading (privacy)
"""
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage

from llm_common import API_KEY, resolve_model

logger = logging.getLogger('brightmind.face_analysis')

FACE_ANALYSIS_SYSTEM = (
    "You write a fun, warm, ENTERTAINMENT-ONLY 'Face Insights' reading for "
    "BrightMind's Face Analysis studio. You are only ever given abstract "
    "geometric ratios (symmetry %, proportion ratios, spacing ratios) that "
    "were computed on the visitor's own device from face-landmark points. "
    "You never see, and are never given, any photo, image, or pixel data.\n\n"
    "STRICT RULES — never violate these:\n"
    "1. This is NOT a medical, dermatological, psychological, or diagnostic "
    "assessment of any kind. Never mention medical/skin conditions, aging, "
    "health risks, or disorders.\n"
    "2. Never guess, infer, or mention age, race, ethnicity, gender, or any "
    "other protected characteristic.\n"
    "3. Never rank, judge, or score attractiveness or beauty. Frame "
    "proportions and symmetry as neutral, interesting facts — like a trivia "
    "fact about the golden ratio — never as a verdict on looks.\n"
    "4. Tone: uplifting, curious, playful — like a fun personality quiz, "
    "not a lab report. 300-500 words.\n"
    "5. Structure: a short headline observation; 3-4 short insight bullets "
    "tied to the SPECIFIC ratios given; one light 'fun fact' tie-in (golden "
    "ratio / classical-art proportion trivia); a warm closing line.\n"
    "6. ALWAYS end with one short italic line reminding the reader this is "
    "playful self-reflection, not scientific or medical advice."
)

METRIC_LABELS = {
    'symmetry_score': 'Facial symmetry score (0-100, higher = more mirror-symmetric)',
    'golden_ratio_match': 'Closeness of face length:width to the classical golden ratio (0-100)',
    'thirds_balance': 'Balance between the middle and lower facial thirds (0-100)',
    'eye_spacing_ratio': 'Inter-eye distance as a ratio of face width',
    'height_width_ratio': 'Visible face height : width ratio',
    'jaw_width_ratio': 'Jaw width as a ratio of full face width',
    'face_shape_estimate': "A rough, playful face-shape guess (e.g. 'oval', 'round')",
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class InterpretBody(BaseModel):
    metrics: dict = Field(default_factory=dict)


def _format_metrics(metrics: dict) -> str:
    lines = []
    for k, v in metrics.items():
        if v is None:
            continue
        label = METRIC_LABELS.get(k, k.replace('_', ' '))
        lines.append(f"- {label}: {v}")
    return '\n'.join(lines) if lines else '- (no measurements provided)'


async def interpret_face_scan(session_id: str, metrics: dict, model_key: Optional[str] = None) -> str:
    provider, model = resolve_model(model_key, 'gemini-2.5-flash')
    chat = LlmChat(api_key=API_KEY, session_id=session_id,
                   system_message=FACE_ANALYSIS_SYSTEM).with_model(provider, model)
    text = (
        "Here are my on-device face-scan measurements (geometric ratios only "
        "— no photo was shared with you). Give me my Face Insights reading:\n\n"
        + _format_metrics(metrics)
    )
    return await chat.send_message(UserMessage(text=text))


def build_router(get_current_user, db):
    router = APIRouter()
    col = db.face_analysis

    @router.post('/api/face-analysis/interpret')
    async def interpret(body: InterpretBody, user=Depends(get_current_user)):
        if not body.metrics:
            raise HTTPException(400, 'No measurements provided — scan a face first')
        try:
            text = await interpret_face_scan(f"{user['id']}:face_analysis", body.metrics)
        except Exception as e:
            logger.exception('face analysis interpret failed')
            raise HTTPException(500, f'Reading failed: {e}')
        doc = {
            'user_id': user['id'],
            'metrics': body.metrics,
            'interpretation': text,
            'updated_at': _now_iso(),
        }
        await col.update_one({'user_id': user['id']}, {'$set': doc}, upsert=True)
        return {'interpretation': text, 'metrics': body.metrics, 'updated_at': doc['updated_at']}

    @router.get('/api/face-analysis/profile')
    async def get_profile(user=Depends(get_current_user)):
        doc = await col.find_one({'user_id': user['id']}, {'_id': 0})
        if not doc:
            return {'metrics': None, 'interpretation': None, 'updated_at': None}
        return doc

    @router.delete('/api/face-analysis/profile')
    async def delete_profile(user=Depends(get_current_user)):
        await col.delete_one({'user_id': user['id']})
        return {'ok': True}

    return router
