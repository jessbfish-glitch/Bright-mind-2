"""
Mood Engine — free, zero-latency sentiment classifier for "The Living AI Hub".

Design intent (see /app/design_guidelines.md -> mood_engine):
  - enum: neutral | joyful | calm | melancholy | tense
  - Runs once per AI reply, no extra LLM call (pure heuristic = $0 cost,
    which matters a lot right now — see plan.md cost-audit notes).
  - Returns a continuous `intensity` (0..1) alongside the category so the
    frontend can do a *graded* reaction (a light nudge for a small shift,
    a real, noticeable shift only for a genuinely intense moment) instead
    of hard-switching colors on every reply.

This is intentionally approximate — it only has to feel emotionally
"in the room" for a living UI, not be a clinical sentiment model.
"""
import re
from typing import Tuple

# Word-boundary lexicons. Phrases are matched as substrings; single words
# are matched with \b...\b so we don't false-positive on prefixes.
_JOYFUL_PHRASES = [
    'congratulations', 'congrats', 'so proud', 'proud of you', 'great news',
    'wonderful news', 'love this', 'this is amazing', 'well done', 'yay',
    "let's celebrate", 'cause for celebration',
]
_JOYFUL_WORDS = [
    'thrilled', 'excited', 'exciting', 'amazing', 'wonderful', 'awesome',
    'fantastic', 'delighted', 'brilliant', 'celebrate', 'celebrating',
    'joy', 'joyful', 'happy', 'happiest', 'laughing', 'haha', 'hooray',
    'incredible', 'stoked', 'ecstatic',
]
_CALM_PHRASES = [
    'take your time', 'no rush', "it's okay", 'it is okay', 'breathe in',
    'one step at a time', 'ease into', 'settle in',
]
_CALM_WORDS = [
    'breathe', 'gently', 'gentle', 'slowly', 'relax', 'relaxed', 'peaceful',
    'grounded', 'steady', 'soothing', 'calm', 'calming', 'rest', 'unwind',
]
_MELANCHOLY_PHRASES = [
    'sorry for your loss', 'hard time', 'rough time', 'difficult time',
    'miss them', 'lost someone', "i'm sorry you're", 'that sounds painful',
    'that sounds exhausting',
]
_MELANCHOLY_WORDS = [
    'grief', 'grieving', 'heartbroken', 'lonely', 'loneliness', 'exhausted',
    'overwhelmed', 'struggling', 'sad', 'sadness', 'painful', 'hurts',
    'hurting', 'crying', 'depressed', 'hopeless', 'heavy', 'ache', 'aching',
    'sorrow', 'mourning', 'tired', 'drained',
]
_TENSE_PHRASES = [
    'red flag', 'right away', 'as soon as possible', 'serious concern',
    'please be careful', 'this is urgent',
]
_TENSE_WORDS = [
    'urgent', 'warning', 'danger', 'dangerous', 'immediately', 'emergency',
    'alarming', 'risk', 'risky', 'critical', 'anxious', 'anxiety', 'panic',
    'scared', 'worried', 'worrying', 'alert', 'caution', 'threat',
]

MOOD_ORDER = ['joyful', 'calm', 'melancholy', 'tense']

_LEXICON = {
    'joyful': (_JOYFUL_PHRASES, _JOYFUL_WORDS),
    'calm': (_CALM_PHRASES, _CALM_WORDS),
    'melancholy': (_MELANCHOLY_PHRASES, _MELANCHOLY_WORDS),
    'tense': (_TENSE_PHRASES, _TENSE_WORDS),
}


def _score_for(text_lower: str, phrases, words) -> float:
    score = 0.0
    for p in phrases:
        if p in text_lower:
            score += 1.6
    for w in words:
        if re.search(rf'\b{re.escape(w)}\b', text_lower):
            score += 1.0
    return score


def classify_mood(text: str) -> Tuple[str, float]:
    """Returns (mood, intensity) where mood is one of the 5-enum values
    and intensity is a 0..1 float describing how strongly the reply
    leans that direction (used by the frontend to decide whether this is
    a 'light touch' shift or a genuinely intense moment)."""
    if not text or not text.strip():
        return 'neutral', 0.0

    t = text.lower()
    scores = {m: _score_for(t, *_LEXICON[m]) for m in MOOD_ORDER}

    # Punctuation / emphasis signals nudge intensity (and lean the
    # ambiguous ones toward joyful-excited vs tense-alarmed).
    bang_count = t.count('!')
    caps_words = len(re.findall(r'\b[A-Z]{3,}\b', text))
    if bang_count:
        # Multiple "!" reads as excitement far more often than alarm.
        scores['joyful'] += min(bang_count, 4) * 0.35
    if caps_words:
        scores['tense'] += min(caps_words, 3) * 0.3

    best_mood = max(scores, key=scores.get)
    best_score = scores[best_mood]

    if best_score <= 0:
        return 'neutral', 0.0

    # Normalize: ~1 keyword hit = a mild, passing mention (low intensity);
    # several hits / phrases = a genuinely strong moment.
    intensity = max(0.0, min(1.0, best_score / 4.5))
    return best_mood, round(intensity, 3)
