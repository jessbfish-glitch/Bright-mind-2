"""Tarot data — Rider–Waite–Smith primary, with brief Thoth/Marseille divergence notes.

All imagery uses the **public-domain** Pamela Colman Smith / Rider–Waite–Smith deck
(first published 1909, US public domain). We reference images via Wikimedia Commons
``Special:FilePath`` URLs because those are stable and re-host-able client-side.

Helpers:
    - ``MAJORS`` / ``MINORS`` constants
    - ``ALL_CARDS`` flat list (78 entries)
    - ``SPREADS`` definitions
    - ``SUITS`` overview content
    - ``image_url(filename)`` builds a stable Wikimedia URL.
"""
from __future__ import annotations
import random
from typing import List, Dict, Optional, Iterable


def image_url(filename: str, width: int = 400) -> str:
    """Build a stable Wikimedia Commons URL for a public-domain RWS card image."""
    return f"https://commons.wikimedia.org/wiki/Special:FilePath/{filename}?width={width}"


# ────────────────────────────────────────────────────────────────────────────
# SUITS — overview content used by the Learn tab
# ────────────────────────────────────────────────────────────────────────────
SUITS = [
    {
        "id": "wands",
        "name": "Wands",
        "element": "Fire",
        "themes": "Creativity · Passion · Will · Action · Spirit",
        "thoth_name": "Wands",
        "marseille_name": "Bâtons (Staves)",
        "history": (
            "Wands (sometimes called Batons, Staves, Rods, or Clubs) descend from the "
            "playing-card suit that became Clubs in modern decks. In the four-suit medieval "
            "card system, Wands represented the peasantry and the workers of the land — "
            "anything cut from a tree and put to work. The Golden Dawn occultists in the "
            "late 1800s mapped Wands to the element of Fire and the spark of will."
        ),
        "general_meaning": (
            "Wands speak to **drive, ambition, and creative momentum**. They show up when "
            "you're igniting a project, fighting for something, or trying to keep a fire "
            "going. Reversed Wands often warn of burnout, scattered energy, or fear of "
            "starting."
        ),
        "court_personality": (
            "Court Wands tend to be bold, magnetic, and self-directed. The Knight is "
            "impulsive; the Queen is warm and charismatic; the King leads from conviction."
        ),
        "icon_color": "pop-red",
    },
    {
        "id": "cups",
        "name": "Cups",
        "element": "Water",
        "themes": "Emotion · Love · Intuition · Relationship · Dream",
        "thoth_name": "Cups",
        "marseille_name": "Coupes (Cups)",
        "history": (
            "Cups (Chalices, Hearts in modern decks) came down from the suit of the clergy "
            "in late-medieval Italy — the cup is the Eucharistic chalice, the holy vessel "
            "that receives. The Golden Dawn assigned Cups to Water: the element of feeling, "
            "memory, and the unconscious."
        ),
        "general_meaning": (
            "Cups govern **the heart and the inner world** — what we feel, who we love, "
            "what we dream, what we grieve. Upright Cups can mean love offered or received, "
            "satisfaction, or emotional clarity. Reversed Cups can mean emotional flooding, "
            "denial, or a heart that's closed off."
        ),
        "court_personality": (
            "Court Cups are sensitive, empathic, and inward. The Page often signals an "
            "emotional message; the Knight is romantic and idealistic; the Queen is "
            "deeply attuned; the King keeps his feelings well-banked and steady."
        ),
        "icon_color": "pop-teal",
    },
    {
        "id": "swords",
        "name": "Swords",
        "element": "Air",
        "themes": "Mind · Truth · Conflict · Communication · Decision",
        "thoth_name": "Swords",
        "marseille_name": "Épées (Swords)",
        "history": (
            "Swords (Spades in modern decks) represented the nobility — the warrior class — "
            "in the medieval suit system. Cut, cold, decisive. The Golden Dawn linked "
            "Swords to Air: the realm of intellect, language, and the cutting clarity of "
            "thought."
        ),
        "general_meaning": (
            "Swords are about **thought, speech, and conflict**. They appear when the work "
            "is mental: making a decision, telling the truth, cutting away what no longer "
            "serves. The suit has a hard reputation because Air can be cold — but Swords "
            "are also discernment, fairness, and intellectual breakthroughs."
        ),
        "court_personality": (
            "Court Swords are sharp, articulate, sometimes cool. The Knight charges in "
            "with conviction; the Queen sees through everything; the King rules by "
            "judgment, sometimes at the cost of warmth."
        ),
        "icon_color": "gold-bright",
    },
    {
        "id": "pentacles",
        "name": "Pentacles",
        "element": "Earth",
        "themes": "Body · Money · Craft · Home · Health · Time",
        "thoth_name": "Disks",
        "marseille_name": "Deniers (Coins)",
        "history": (
            "Pentacles (also Coins, Disks, Diamonds) come from the merchant class of the "
            "medieval suit system — they are the round gold piece. The Golden Dawn renamed "
            "the suit Pentacles and assigned it to Earth: the body, the material world, "
            "and the slow accumulation of skill and wealth."
        ),
        "general_meaning": (
            "Pentacles cover **the physical and the practical** — money, health, work, "
            "home, food, craftsmanship, time. Upright they often mean stable growth, "
            "competence, or material reward. Reversed they hint at scarcity, greed, "
            "neglect of the body, or work without joy."
        ),
        "court_personality": (
            "Court Pentacles are grounded, reliable, and patient. The Page is a learner; "
            "the Knight is slow but unstoppable; the Queen is nurturing and abundant; "
            "the King is a builder who keeps what he makes."
        ),
        "icon_color": "pop-lime",
    },
]


# ────────────────────────────────────────────────────────────────────────────
# MAJOR ARCANA — 22 cards
# Keywords kept tight; the LLM weaves these into the full reading.
# ────────────────────────────────────────────────────────────────────────────
MAJORS: List[Dict] = [
    {"id": "fool",            "number": 0,  "name": "The Fool",            "image": "RWS_Tarot_00_Fool.jpg",
     "upright": ["new beginnings", "leap of faith", "innocence", "freedom", "the unknown"],
     "reversed": ["recklessness", "fear of starting", "naive choices", "lost potential"],
     "themes": "Beginnings · risk · trust",
     "thoth_note": "Thoth Fool is wilder and more mystical — the unconditioned consciousness.",
     "marseille_note": "Le Mat (Marseille) is wandering rather than leaping; less hopeful, more vagabond."},
    {"id": "magician",        "number": 1,  "name": "The Magician",        "image": "RWS_Tarot_01_Magician.jpg",
     "upright": ["manifestation", "skill", "resourcefulness", "focused will"],
     "reversed": ["manipulation", "scattered power", "untapped talent"],
     "themes": "Will · agency · focus",
     "thoth_note": "Thoth: 'The Magus' — more cerebral, holding many tools simultaneously.",
     "marseille_note": "Le Bateleur is a street performer — emphasizes craft and dexterity over esoteric power."},
    {"id": "high_priestess",  "number": 2,  "name": "The High Priestess",  "image": "RWS_Tarot_02_High_Priestess.jpg",
     "upright": ["intuition", "inner voice", "the unconscious", "mystery", "patience"],
     "reversed": ["disconnection from intuition", "secrets surfacing", "ignored knowing"],
     "themes": "Intuition · stillness · hidden knowledge",
     "thoth_note": "Thoth Priestess emphasizes lunar pure-knowing more starkly.",
     "marseille_note": "La Papesse — controversial historically as the 'female pope'; symbolizes hidden authority."},
    {"id": "empress",         "number": 3,  "name": "The Empress",         "image": "RWS_Tarot_03_Empress.jpg",
     "upright": ["abundance", "creativity", "mothering", "sensuality", "nature"],
     "reversed": ["smothering", "creative block", "over-giving", "stagnation"],
     "themes": "Fertility · nurturing · creation",
     "thoth_note": "Thoth: the love-and-nature aspect is even more central, deeply Venusian.",
     "marseille_note": "L'Impératrice carries the same nurturing-rulership reading."},
    {"id": "emperor",         "number": 4,  "name": "The Emperor",         "image": "RWS_Tarot_04_Emperor.jpg",
     "upright": ["structure", "authority", "leadership", "fatherhood", "boundary"],
     "reversed": ["domination", "rigidity", "absent or harsh father", "control issues"],
     "themes": "Order · authority · stability",
     "thoth_note": "Thoth Emperor is more martial — direct fire energy.",
     "marseille_note": "L'Empereur — leans slightly less authoritarian, more stabilizing."},
    {"id": "hierophant",      "number": 5,  "name": "The Hierophant",      "image": "RWS_Tarot_05_Hierophant.jpg",
     "upright": ["tradition", "spiritual teaching", "institutions", "conformity", "mentorship"],
     "reversed": ["challenging dogma", "personal belief", "leaving the institution"],
     "themes": "Belief systems · tradition · teaching",
     "thoth_note": "Thoth: 'The Hierophant' carries heavy Aeon-of-Horus symbolism.",
     "marseille_note": "Le Pape — explicitly the Pope; a clearer 'institutional church' reading."},
    {"id": "lovers",          "number": 6,  "name": "The Lovers",          "image": "RWS_Tarot_06_Lovers.jpg",
     "upright": ["partnership", "choice", "values aligning", "union"],
     "reversed": ["misalignment", "indecision", "value conflict", "imbalance"],
     "themes": "Partnership · choice · alignment",
     "thoth_note": "Thoth Lovers is explicitly about the alchemical wedding — opposites uniting.",
     "marseille_note": "L'Amoureux — features a choice between two figures, emphasizing decision over partnership."},
    {"id": "chariot",         "number": 7,  "name": "The Chariot",         "image": "RWS_Tarot_07_Chariot.jpg",
     "upright": ["willpower", "victory", "drive", "self-discipline", "momentum"],
     "reversed": ["loss of direction", "burnout", "self-sabotage", "running on fumes"],
     "themes": "Drive · discipline · direction",
     "thoth_note": "Thoth Chariot emphasizes the Holy Grail held by the charioteer.",
     "marseille_note": "Le Chariot — straightforward triumphal reading."},
    {"id": "strength",        "number": 8,  "name": "Strength",            "image": "RWS_Tarot_08_Strength.jpg",
     "upright": ["courage", "gentle power", "patience with self", "inner strength"],
     "reversed": ["self-doubt", "force where softness is needed", "rage"],
     "themes": "Inner courage · compassion · steadiness",
     "thoth_note": "Thoth swaps Strength (here called 'Lust') with Justice — Strength is #11 there.",
     "marseille_note": "La Force — emphasizes physical mastery over the beast more than gentleness."},
    {"id": "hermit",          "number": 9,  "name": "The Hermit",          "image": "RWS_Tarot_09_Hermit.jpg",
     "upright": ["solitude", "inner search", "wisdom", "withdrawal"],
     "reversed": ["isolation", "loneliness", "refusing help", "lost in your head"],
     "themes": "Solitude · introspection · wisdom",
     "thoth_note": "Thoth Hermit echoes the same withdrawal-for-wisdom symbolism.",
     "marseille_note": "L'Ermite — almost identical."},
    {"id": "wheel",           "number": 10, "name": "Wheel of Fortune",    "image": "RWS_Tarot_10_Wheel_of_Fortune.jpg",
     "upright": ["change", "cycles", "fate", "luck turning"],
     "reversed": ["stuck cycle", "bad timing", "resisting change"],
     "themes": "Cycles · fate · turning points",
     "thoth_note": "Thoth 'Fortune' emphasizes the cosmic cycle.",
     "marseille_note": "La Roue de Fortune — explicit medieval rota-fortunae imagery."},
    {"id": "justice",         "number": 11, "name": "Justice",             "image": "RWS_Tarot_11_Justice.jpg",
     "upright": ["fairness", "truth", "accountability", "cause and effect"],
     "reversed": ["injustice", "imbalance", "avoidance of consequences"],
     "themes": "Truth · fairness · consequence",
     "thoth_note": "Thoth calls this 'Adjustment' and ranks it differently (see Strength note).",
     "marseille_note": "La Justice — classical scales-and-sword imagery."},
    {"id": "hanged_man",      "number": 12, "name": "The Hanged Man",      "image": "RWS_Tarot_12_Hanged_Man.jpg",
     "upright": ["surrender", "new perspective", "pause", "sacrifice for insight"],
     "reversed": ["stalling", "martyrdom", "stuck upside down"],
     "themes": "Surrender · perspective · pause",
     "thoth_note": "Thoth: 'The Hanged Man' carries water-of-baptism symbolism.",
     "marseille_note": "Le Pendu — reads slightly more as suspended judgment."},
    {"id": "death",           "number": 13, "name": "Death",               "image": "RWS_Tarot_13_Death.jpg",
     "upright": ["transformation", "endings that make space", "release", "metamorphosis"],
     "reversed": ["fear of change", "clinging", "incomplete endings"],
     "themes": "Endings · transformation · release",
     "thoth_note": "Thoth Death emphasizes the active alchemical putrefaction stage.",
     "marseille_note": "Marseille's card 13 has no name printed — the unnamed one — emphasizing taboo."},
    {"id": "temperance",      "number": 14, "name": "Temperance",          "image": "RWS_Tarot_14_Temperance.jpg",
     "upright": ["balance", "blending opposites", "moderation", "patience"],
     "reversed": ["imbalance", "excess", "rushing"],
     "themes": "Balance · alchemy · patience",
     "thoth_note": "Thoth: 'Art' — the alchemical wedding of opposites is foregrounded.",
     "marseille_note": "La Tempérance — emphasizes pouring and patient mixing."},
    {"id": "devil",           "number": 15, "name": "The Devil",           "image": "RWS_Tarot_15_Devil.jpg",
     "upright": ["attachment", "shadow", "addiction", "what binds you", "materialism"],
     "reversed": ["release from chains", "reclaiming power", "shadow work succeeding"],
     "themes": "Attachment · shadow · chains",
     "thoth_note": "Thoth Devil is a goat-headed force; less moralistic, more about raw drive.",
     "marseille_note": "Le Diable — figures are chained; very similar in spirit to RWS."},
    {"id": "tower",           "number": 16, "name": "The Tower",           "image": "RWS_Tarot_16_Tower.jpg",
     "upright": ["sudden change", "revelation", "collapse of false structure", "shock"],
     "reversed": ["avoided disaster", "slow unraveling", "fear of the inevitable"],
     "themes": "Sudden collapse · revelation · necessary destruction",
     "thoth_note": "Thoth Tower also called 'War' — destructive force of Mars.",
     "marseille_note": "La Maison Dieu ('the house of God') — emphasizes a struck spiritual structure."},
    {"id": "star",            "number": 17, "name": "The Star",            "image": "RWS_Tarot_17_Star.jpg",
     "upright": ["hope", "renewal", "calm after storm", "guidance", "healing"],
     "reversed": ["loss of faith", "discouragement", "dimmed hope"],
     "themes": "Hope · renewal · gentle guidance",
     "thoth_note": "Thoth Star centers on Nuit, the goddess of the night sky.",
     "marseille_note": "L'Étoile — almost identical reading."},
    {"id": "moon",            "number": 18, "name": "The Moon",            "image": "RWS_Tarot_18_Moon.jpg",
     "upright": ["intuition", "illusion", "dreams", "subconscious", "uncertainty"],
     "reversed": ["truth revealed", "fear dissipating", "clarity"],
     "themes": "Illusion · intuition · the subconscious",
     "thoth_note": "Thoth Moon is darker — emphasizes the underworld journey.",
     "marseille_note": "La Lune — similar dream/illusion themes; the crayfish detail is shared."},
    {"id": "sun",             "number": 19, "name": "The Sun",             "image": "RWS_Tarot_19_Sun.jpg",
     "upright": ["joy", "vitality", "success", "warmth", "clarity"],
     "reversed": ["temporary cloud", "delayed joy", "feeling dimmed"],
     "themes": "Joy · vitality · success",
     "thoth_note": "Thoth Sun is even more triumphal — twin solar children.",
     "marseille_note": "Le Soleil — same warm, bright reading."},
    {"id": "judgement",       "number": 20, "name": "Judgement",           "image": "RWS_Tarot_20_Judgement.jpg",
     "upright": ["calling", "rebirth", "reckoning", "awakening", "forgiveness"],
     "reversed": ["self-judgment", "ignoring the call", "stuck in shame"],
     "themes": "Reckoning · awakening · second chance",
     "thoth_note": "Thoth: 'The Aeon' — emphasizes a new age dawning rather than a personal call.",
     "marseille_note": "Le Jugement — explicitly Christian resurrection imagery."},
    {"id": "world",           "number": 21, "name": "The World",           "image": "RWS_Tarot_21_World.jpg",
     "upright": ["completion", "wholeness", "integration", "arrival", "fulfilment"],
     "reversed": ["near-completion", "loose ends", "delayed arrival"],
     "themes": "Completion · integration · arrival",
     "thoth_note": "Thoth: 'The Universe' — emphasizes cosmic completeness.",
     "marseille_note": "Le Monde — almost identical reading."},
]


# ────────────────────────────────────────────────────────────────────────────
# MINOR ARCANA — 56 cards (Ace through King for each suit)
# Compact keyword model; rich interpretation is added by the LLM at read-time.
# ────────────────────────────────────────────────────────────────────────────

def _minor(suit: str, num: int, name: str, image: str,
           upright: List[str], reversed_: List[str]) -> Dict:
    return {
        "id": f"{suit}_{num}",
        "number": num,
        "name": name,
        "suit": suit,
        "image": image,
        "upright": upright,
        "reversed": reversed_,
    }


MINORS: List[Dict] = [
    # WANDS
    _minor("wands", 1,  "Ace of Wands",   "Wands01.jpg",
           ["spark", "new venture", "inspiration", "creative seed"],
           ["delay starting", "scattered idea", "missed spark"]),
    _minor("wands", 2,  "Two of Wands",   "Wands02.jpg",
           ["planning the next move", "future view", "decision to leave the comfortable"],
           ["staying put out of fear", "indecision", "narrow horizon"]),
    _minor("wands", 3,  "Three of Wands", "Wands03.jpg",
           ["expansion", "waiting for return", "long view paying off"],
           ["delays in returns", "scope too small", "isolation from collaborators"]),
    _minor("wands", 4,  "Four of Wands",  "Wands04.jpg",
           ["celebration", "homecoming", "stable milestone", "community"],
           ["unstable foundation", "skipped celebration", "missing home"]),
    _minor("wands", 5,  "Five of Wands",  "Wands05.jpg",
           ["healthy competition", "friction that sharpens", "scrappy disagreement"],
           ["ego clashes", "petty conflict", "avoidance"]),
    _minor("wands", 6,  "Six of Wands",   "Wands06.jpg",
           ["public victory", "recognition", "winning lap"],
           ["hollow win", "fame without substance", "post-victory let-down"]),
    _minor("wands", 7,  "Seven of Wands", "Wands07.jpg",
           ["defending your ground", "standing your position", "outnumbered but holding"],
           ["overwhelm", "giving ground prematurely", "exhausted defense"]),
    _minor("wands", 8,  "Eight of Wands", "Wands08.jpg",
           ["swift movement", "messages arriving", "rapid progress"],
           ["delays", "scattered communication", "missed signals"]),
    _minor("wands", 9,  "Nine of Wands",  "Wands09.jpg",
           ["resilience", "last guard", "battle-worn but still up"],
           ["paranoia", "exhaustion", "trust issues from old wounds"]),
    _minor("wands", 10, "Ten of Wands",   "Wands10.jpg",
           ["heavy load", "responsibility crushing", "near-finish overload"],
           ["putting the load down", "delegating", "release"]),
    _minor("wands", 11, "Page of Wands",  "Wands11.jpg",
           ["curious sparks", "new creative interest", "youthful boldness"],
           ["false start", "boredom", "showing off"]),
    _minor("wands", 12, "Knight of Wands","Wands12.jpg",
           ["bold action", "adventure", "charging ahead"],
           ["impulsivity", "reckless burnout", "all-flame-no-direction"]),
    _minor("wands", 13, "Queen of Wands", "Wands13.jpg",
           ["confident warmth", "magnetic presence", "creative leadership"],
           ["jealousy", "burnout under spotlight", "performative warmth"]),
    _minor("wands", 14, "King of Wands",  "Wands14.jpg",
           ["visionary leadership", "long-burning conviction", "creative mastery"],
           ["domineering", "vision without execution", "ego"]),
    # CUPS
    _minor("cups", 1,  "Ace of Cups",   "Cups01.jpg",
           ["emotional opening", "new love", "compassion overflowing"],
           ["blocked feeling", "emotional spilling", "cup running dry"]),
    _minor("cups", 2,  "Two of Cups",   "Cups02.jpg",
           ["mutual love", "equal partnership", "the pact between two"],
           ["mismatch", "unequal investment", "small rupture"]),
    _minor("cups", 3,  "Three of Cups", "Cups03.jpg",
           ["community", "celebration", "chosen family"],
           ["gossip", "third-wheeling", "celebration that masks something"]),
    _minor("cups", 4,  "Four of Cups",  "Cups04.jpg",
           ["meh", "what's already here is missed", "introspective discontent"],
           ["accepting an offer", "waking up to what's given", "snapping out of it"]),
    _minor("cups", 5,  "Five of Cups",  "Cups05.jpg",
           ["grief", "loss focused on", "two cups still standing"],
           ["beginning to look up", "integrating the loss", "small hope"]),
    _minor("cups", 6,  "Six of Cups",   "Cups06.jpg",
           ["nostalgia", "innocence", "old friend returns"],
           ["stuck in the past", "idealizing childhood", "letting go of an old story"]),
    _minor("cups", 7,  "Seven of Cups", "Cups07.jpg",
           ["many choices", "fantasy", "options that aren't all real"],
           ["choosing", "cutting through illusion", "commitment"]),
    _minor("cups", 8,  "Eight of Cups", "Cups08.jpg",
           ["walking away from what's incomplete", "soul migration", "release"],
           ["staying when you should leave", "fear of moving on", "doubling back"]),
    _minor("cups", 9,  "Nine of Cups",  "Cups09.jpg",
           ["wish granted", "contentment", "small luxuries fulfilled"],
           ["smug satisfaction", "wish that didn't fill the cup", "indulgence"]),
    _minor("cups", 10, "Ten of Cups",   "Cups10.jpg",
           ["lasting joy", "family flourishing", "the picture-perfect"],
           ["picture-perfect facade", "fractured family", "ideal not yet real"]),
    _minor("cups", 11, "Page of Cups",  "Cups11.jpg",
           ["sensitive message", "a tender invitation", "creative-emotional opening"],
           ["emotional immaturity", "moods", "creative block"]),
    _minor("cups", 12, "Knight of Cups","Cups12.jpg",
           ["romantic offer", "following the heart", "knight of feeling"],
           ["fickleness", "fantasy over reality", "broken promise"]),
    _minor("cups", 13, "Queen of Cups", "Cups13.jpg",
           ["deep empathy", "emotional wisdom", "intuitive carrier"],
           ["overwhelm", "emotional bleed", "drowning in others' feelings"]),
    _minor("cups", 14, "King of Cups",  "Cups14.jpg",
           ["mastered emotion", "steady warmth", "wise heart"],
           ["repressed feeling", "passive aggression", "icy calm"]),
    # SWORDS
    _minor("swords", 1,  "Ace of Swords",   "Swords01.jpg",
           ["breakthrough", "clear truth", "decisive insight"],
           ["confusion", "miscommunication", "truth twisted"]),
    _minor("swords", 2,  "Two of Swords",   "Swords02.jpg",
           ["stalemate", "willful blindness", "two equally weighted options"],
           ["seeing again", "decision made", "lifting the blindfold"]),
    _minor("swords", 3,  "Three of Swords", "Swords03.jpg",
           ["heartbreak", "painful truth", "necessary grief"],
           ["beginning to heal", "self-forgiveness", "release of grief"]),
    _minor("swords", 4,  "Four of Swords",  "Swords04.jpg",
           ["rest", "retreat to heal", "intentional pause"],
           ["restless mind", "burnout from refusing rest", "stuck in convalescence"]),
    _minor("swords", 5,  "Five of Swords",  "Swords05.jpg",
           ["winning at a cost", "conflict that scars", "ego over connection"],
           ["truce", "reconciliation", "stepping back from the fight"]),
    _minor("swords", 6,  "Six of Swords",   "Swords06.jpg",
           ["transition to calmer water", "moving on", "ferry to a new shore"],
           ["unfinished departure", "carrying the trouble along", "rough crossing"]),
    _minor("swords", 7,  "Seven of Swords", "Swords07.jpg",
           ["strategy", "stealth", "taking what isn't yours", "running off"],
           ["confession", "caught out", "returning what was taken"]),
    _minor("swords", 8,  "Eight of Swords", "Swords08.jpg",
           ["self-imposed limits", "mental trap", "feeling cornered"],
           ["finding the way out", "removing the blindfold", "freedom of mind"]),
    _minor("swords", 9,  "Nine of Swords",  "Swords09.jpg",
           ["anxiety", "3 a.m. spirals", "catastrophizing"],
           ["coming down from panic", "talking it out", "morning light"]),
    _minor("swords", 10, "Ten of Swords",   "Swords10.jpg",
           ["rock bottom", "the ending of an over-thought cycle", "final blow"],
           ["recovery dawning", "lesson absorbed", "rising from the worst"]),
    _minor("swords", 11, "Page of Swords",  "Swords11.jpg",
           ["sharp curiosity", "investigative messenger", "blunt question"],
           ["gossip", "snooping", "ill-timed truth"]),
    _minor("swords", 12, "Knight of Swords","Swords12.jpg",
           ["charging in with a point to make", "ideological speed", "argumentative drive"],
           ["reckless words", "intellectual bullying", "speed that breaks things"]),
    _minor("swords", 13, "Queen of Swords", "Swords13.jpg",
           ["clear-eyed wisdom", "earned discernment", "loving directness"],
           ["coldness", "cynicism", "harsh judgment"]),
    _minor("swords", 14, "King of Swords",  "Swords14.jpg",
           ["clear authority", "principled judgment", "ethical command"],
           ["authoritarianism", "intellectual ego", "judgment without compassion"]),
    # PENTACLES (Wikimedia filename prefix is "Pents")
    _minor("pentacles", 1,  "Ace of Pentacles",   "Pents01.jpg",
           ["material seed", "new job/money/home", "tangible opportunity"],
           ["missed opportunity", "shaky foundation", "delayed start"]),
    _minor("pentacles", 2,  "Two of Pentacles",   "Pents02.jpg",
           ["juggling", "balancing demands", "adapting to flux"],
           ["dropped balls", "overwhelm", "unsustainable balancing"]),
    _minor("pentacles", 3,  "Three of Pentacles", "Pents03.jpg",
           ["collaboration", "craft recognized", "team apprenticeship"],
           ["misaligned team", "lack of credit", "skills mismatch"]),
    _minor("pentacles", 4,  "Four of Pentacles",  "Pents04.jpg",
           ["security", "keeping what you have", "guardedness"],
           ["loosening grip", "generosity returning", "letting it move"]),
    _minor("pentacles", 5,  "Five of Pentacles",  "Pents05.jpg",
           ["material lack", "feeling shut out", "spiritual chill"],
           ["help arriving", "warmth returning", "leaving the cold"]),
    _minor("pentacles", 6,  "Six of Pentacles",   "Pents06.jpg",
           ["giving and receiving", "fair exchange", "right-sized generosity"],
           ["uneven exchange", "strings attached", "debt cycle"]),
    _minor("pentacles", 7,  "Seven of Pentacles", "Pents07.jpg",
           ["patient assessment", "looking at the long game", "harvest evaluation"],
           ["impatience", "abandoning the slow yield", "wrong field"]),
    _minor("pentacles", 8,  "Eight of Pentacles", "Pents08.jpg",
           ["mastery through repetition", "honed craft", "deep work"],
           ["boredom with the work", "shortcuts", "going through the motions"]),
    _minor("pentacles", 9,  "Nine of Pentacles",  "Pents09.jpg",
           ["self-made comfort", "earned luxury", "solo abundance"],
           ["loneliness inside the comfort", "showy abundance", "earned but unenjoyed"]),
    _minor("pentacles", 10, "Ten of Pentacles",   "Pents10.jpg",
           ["multi-generational stability", "legacy", "family wealth"],
           ["inheritance fights", "legacy at risk", "fractured family business"]),
    _minor("pentacles", 11, "Page of Pentacles",  "Pents11.jpg",
           ["learner's mind", "studying a new skill", "earnest beginning"],
           ["dabbling", "all study no practice", "delayed start"]),
    _minor("pentacles", 12, "Knight of Pentacles","Pents12.jpg",
           ["slow and steady", "reliable progress", "patient pursuit"],
           ["stuck in routine", "stubbornness", "boredom"]),
    _minor("pentacles", 13, "Queen of Pentacles", "Pents13.jpg",
           ["nurturing abundance", "rooted home", "embodied generosity"],
           ["self-neglect for others", "over-functioning", "burnout in caregiving"]),
    _minor("pentacles", 14, "King of Pentacles",  "Pents14.jpg",
           ["established wealth", "competent stewardship", "patriarch of resources"],
           ["greed", "stinginess", "valuing only the material"]),
]


# Build flat list + lookup ────────────────────────────────────────────────────
ALL_CARDS: List[Dict] = []
for c in MAJORS:
    ALL_CARDS.append({
        **c,
        "id": c["id"],
        "arcana": "major",
        "suit": None,
        "image_url": image_url(c["image"]),
    })
for c in MINORS:
    ALL_CARDS.append({
        **c,
        "arcana": "minor",
        "image_url": image_url(c["image"]),
    })
CARD_BY_ID: Dict[str, Dict] = {c["id"]: c for c in ALL_CARDS}
CARD_BY_NAME: Dict[str, Dict] = {c["name"].lower(): c for c in ALL_CARDS}


# ────────────────────────────────────────────────────────────────────────────
# SPREADS
# ────────────────────────────────────────────────────────────────────────────
SPREADS: List[Dict] = [
    {
        "id": "single",
        "name": "Single Card",
        "count": 1,
        "history": (
            "The simplest possible draw — used for daily reflection and yes/no-ish "
            "questions. Predates formal cartomancy; people have been pulling one card "
            "as a focal meditation for centuries."
        ),
        "best_for": "Daily check-in · one focused question · meditation seed",
        "positions": [
            {"index": 1, "name": "The Card", "meaning": "The whole picture — what the day or question wants you to see."},
        ],
    },
    {
        "id": "three_card",
        "name": "Three Card — Past · Present · Future",
        "count": 3,
        "history": (
            "Popularized in the 19th century by French cartomancers like Etteilla. The "
            "classic linear narrative spread."
        ),
        "best_for": "Tracking a thread over time · understanding momentum",
        "positions": [
            {"index": 1, "name": "Past",    "meaning": "What you're carrying in from before — root of the situation."},
            {"index": 2, "name": "Present", "meaning": "Where you are now — what's actually live."},
            {"index": 3, "name": "Future",  "meaning": "Where this is tending if nothing changes."},
        ],
    },
    {
        "id": "sao",
        "name": "Three Card — Situation · Action · Outcome",
        "count": 3,
        "history": (
            "A modern reframe of the linear three-card spread, popular since the 1980s "
            "self-help wave. More agentic than the past/present/future variant."
        ),
        "best_for": "Decisions · planning · 'what should I do?' questions",
        "positions": [
            {"index": 1, "name": "Situation", "meaning": "The honest picture of where you are."},
            {"index": 2, "name": "Action",    "meaning": "What this calls for you to do."},
            {"index": 3, "name": "Outcome",   "meaning": "Where that action leads."},
        ],
    },
    {
        "id": "celtic_cross",
        "name": "Celtic Cross",
        "count": 10,
        "history": (
            "Codified by Arthur Edward Waite in 'The Pictorial Key to the Tarot' (1910) — "
            "the most famous spread in modern Western tarot."
        ),
        "best_for": "Complex situations · long-form readings · life questions",
        "positions": [
            {"index": 1,  "name": "The Heart",            "meaning": "The core of the situation."},
            {"index": 2,  "name": "The Cross",            "meaning": "What crosses or challenges you."},
            {"index": 3,  "name": "Foundation",           "meaning": "The root beneath this — what's already true."},
            {"index": 4,  "name": "Recent Past",          "meaning": "What's just leaving."},
            {"index": 5,  "name": "Crown / Aspiration",   "meaning": "What you're aimed at, consciously."},
            {"index": 6,  "name": "Near Future",          "meaning": "What's coming if you stay on this path."},
            {"index": 7,  "name": "You",                  "meaning": "Your own stance and posture in this."},
            {"index": 8,  "name": "Environment",          "meaning": "What others / the world are bringing."},
            {"index": 9,  "name": "Hopes & Fears",        "meaning": "What you secretly want or dread here."},
            {"index": 10, "name": "Outcome",              "meaning": "Where this is most likely to land."},
        ],
    },
    {
        "id": "horseshoe",
        "name": "Horseshoe (7 Card)",
        "count": 7,
        "history": (
            "A 19th-century variant traditionally laid in a horseshoe shape, focused on "
            "advice rather than fate."
        ),
        "best_for": "Decisions · advice-seeking readings · weighing influences",
        "positions": [
            {"index": 1, "name": "Past",          "meaning": "What's behind this."},
            {"index": 2, "name": "Present",       "meaning": "What's true right now."},
            {"index": 3, "name": "Hidden Influences", "meaning": "What you're not seeing."},
            {"index": 4, "name": "Obstacles",     "meaning": "What's in the way."},
            {"index": 5, "name": "Environment",   "meaning": "What others are bringing."},
            {"index": 6, "name": "Best Action",   "meaning": "What you should do."},
            {"index": 7, "name": "Likely Outcome","meaning": "Where this is tending."},
        ],
    },
    {
        "id": "relationship",
        "name": "Relationship Spread (5 Card)",
        "count": 5,
        "history": (
            "Modern; codified in the late 20th century in books like Rachel Pollack's "
            "writing. Built for partnership questions of any kind (romantic, family, work)."
        ),
        "best_for": "Any pair-bond · friendships · work partnerships · family",
        "positions": [
            {"index": 1, "name": "You",           "meaning": "What you're bringing to the dynamic."},
            {"index": 2, "name": "Them",          "meaning": "What they're bringing."},
            {"index": 3, "name": "The Bond",      "meaning": "What's between you — the actual relationship."},
            {"index": 4, "name": "Challenge",     "meaning": "The friction or block."},
            {"index": 5, "name": "Path Forward",  "meaning": "What helps this grow."},
        ],
    },
]
SPREAD_BY_ID: Dict[str, Dict] = {s["id"]: s for s in SPREADS}


# ────────────────────────────────────────────────────────────────────────────
# Draw / lookup helpers
# ────────────────────────────────────────────────────────────────────────────
def draw_spread(spread_id: str, allow_reversed: bool = True,
                seed: Optional[int] = None) -> Dict:
    """Draw a unique set of cards for a spread. Returns the spread + drawn cards."""
    spread = SPREAD_BY_ID.get(spread_id)
    if not spread:
        raise ValueError(f"Unknown spread '{spread_id}'")
    rng = random.Random(seed) if seed is not None else random.Random()
    indices = list(range(len(ALL_CARDS)))
    rng.shuffle(indices)
    drawn = []
    for i, idx in enumerate(indices[: spread["count"]]):
        card = ALL_CARDS[idx]
        reversed_ = bool(rng.getrandbits(1)) if allow_reversed else False
        pos = spread["positions"][i]
        drawn.append({
            "position": pos["index"],
            "position_name": pos["name"],
            "position_meaning": pos["meaning"],
            "card_id": card["id"],
            "name": card["name"],
            "arcana": card["arcana"],
            "suit": card.get("suit"),
            "number": card.get("number"),
            "reversed": reversed_,
            "image_url": card["image_url"],
            "upright_keywords": card["upright"],
            "reversed_keywords": card["reversed"],
        })
    return {
        "spread": {
            "id": spread["id"],
            "name": spread["name"],
            "count": spread["count"],
            "history": spread["history"],
            "best_for": spread["best_for"],
            "positions": spread["positions"],
        },
        "cards": drawn,
    }


def resolve_manual_cards(spread_id: str,
                         entries: Iterable[Dict]) -> Dict:
    """Resolve a list of {name/id, reversed} entries into the same shape as draw_spread."""
    spread = SPREAD_BY_ID.get(spread_id)
    if not spread:
        raise ValueError(f"Unknown spread '{spread_id}'")
    entries = list(entries)
    if len(entries) > spread["count"]:
        raise ValueError(f"Too many cards for spread {spread_id} (max {spread['count']})")
    drawn = []
    for i, e in enumerate(entries):
        card = None
        if e.get("id"):
            card = CARD_BY_ID.get(e["id"])
        if not card and e.get("name"):
            card = CARD_BY_NAME.get(e["name"].strip().lower())
        if not card:
            raise ValueError(f"Could not match card #{i + 1}: {e}")
        pos = spread["positions"][i]
        drawn.append({
            "position": pos["index"],
            "position_name": pos["name"],
            "position_meaning": pos["meaning"],
            "card_id": card["id"],
            "name": card["name"],
            "arcana": card["arcana"],
            "suit": card.get("suit"),
            "number": card.get("number"),
            "reversed": bool(e.get("reversed", False)),
            "image_url": card["image_url"],
            "upright_keywords": card["upright"],
            "reversed_keywords": card["reversed"],
        })
    return {
        "spread": {
            "id": spread["id"],
            "name": spread["name"],
            "count": spread["count"],
            "history": spread["history"],
            "best_for": spread["best_for"],
            "positions": spread["positions"],
        },
        "cards": drawn,
    }


def draw_custom_spread(count: int,
                       positions: Iterable[Dict],
                       allow_reversed: bool = True,
                       seed: Optional[int] = None) -> Dict:
    """Draw `count` unique cards for a user-defined spread.

    ``positions`` is a list of ``{"name": str, "meaning": str}`` entries whose
    length must equal ``count``. Returns the same shape as ``draw_spread`` so
    downstream consumers (LLM prompt renderer, UI) don't need to branch.
    """
    positions = list(positions)
    try:
        count = int(count)
    except (TypeError, ValueError):
        raise ValueError('count must be an integer')
    if count < 1 or count > 21:
        raise ValueError('count must be between 1 and 21')
    if len(positions) != count:
        raise ValueError(f'Expected {count} position entries, got {len(positions)}')
    for i, p in enumerate(positions):
        if not (p.get('name') or '').strip():
            raise ValueError(f'Position #{i + 1} needs a name')

    rng = random.Random(seed) if seed is not None else random.Random()
    # Users can pin specific cards to specific positions by passing
    # ``card_id`` (or ``name``) and/or ``reversed`` per position. Any
    # position left blank is drawn randomly from the remaining pool.
    used_ids: set = set()
    resolved_cards: List[Optional[Dict]] = [None] * count
    resolved_reversed: List[Optional[bool]] = [None] * count
    for i, p in enumerate(positions):
        cid = (p.get('card_id') or '').strip() if isinstance(p.get('card_id'), str) else p.get('card_id')
        cname = (p.get('name_card') or p.get('card_name') or '').strip()
        card = None
        if cid:
            card = CARD_BY_ID.get(cid)
        if not card and cname:
            card = CARD_BY_NAME.get(cname.lower())
        if card:
            if card['id'] in used_ids:
                raise ValueError(f"Position #{i + 1}: card '{card['name']}' is already used in another position")
            used_ids.add(card['id'])
            resolved_cards[i] = card
        if p.get('reversed') is not None:
            resolved_reversed[i] = bool(p.get('reversed'))

    # Shuffle remaining cards for random fills.
    remaining = [c for c in ALL_CARDS if c['id'] not in used_ids]
    rng.shuffle(remaining)
    fill_iter = iter(remaining)

    drawn = []
    normalized_positions = []
    for i in range(count):
        card = resolved_cards[i]
        if card is None:
            card = next(fill_iter)
        rev = resolved_reversed[i]
        if rev is None:
            rev = bool(rng.getrandbits(1)) if allow_reversed else False
        p = positions[i]
        pos_name = p['name'].strip()
        pos_meaning = (p.get('meaning') or '').strip() or pos_name
        normalized_positions.append({
            'index': i + 1,
            'name': pos_name,
            'meaning': pos_meaning,
        })
        drawn.append({
            'position': i + 1,
            'position_name': pos_name,
            'position_meaning': pos_meaning,
            'card_id': card['id'],
            'name': card['name'],
            'arcana': card['arcana'],
            'suit': card.get('suit'),
            'number': card.get('number'),
            'reversed': rev,
            'image_url': card['image_url'],
            'upright_keywords': card['upright'],
            'reversed_keywords': card['reversed'],
        })
    return {
        'spread': {
            'id': 'custom',
            'name': 'Custom Spread',
            'count': count,
            'history': 'User-defined layout \u2014 you choose how many cards and what each position asks.',
            'best_for': "Bespoke questions that don\u2019t fit a classic spread.",
            'positions': normalized_positions,
        },
        'cards': drawn,
    }



# ────────────────────────────────────────────────────────────────────────────
# How-to-read content (used by the Learn tab)
# ────────────────────────────────────────────────────────────────────────────
HOW_TO_READ = [
    {
        "title": "1 · Set the question",
        "body": (
            "Tarot rewards specific, open questions. Avoid yes/no. Prefer: "
            "'What's underneath the tension between me and X?' or 'What does the next "
            "step in this project actually require?' over 'Will I get the job?'."
        ),
    },
    {
        "title": "2 · Choose a spread",
        "body": (
            "Use the simplest spread that fits the question. A single card for a daily "
            "check-in; three cards for a situation/action/outcome; Celtic Cross only "
            "when the question is large and deserves a long sit."
        ),
    },
    {
        "title": "3 · Look at the image first, not the meaning",
        "body": (
            "Before consulting any book, look at the card. What's the first object that "
            "pulls your eye? What's the body language? What season is it? Your gut "
            "response is half the reading."
        ),
    },
    {
        "title": "4 · Read each card in its position",
        "body": (
            "A card means something different in 'Obstacle' than in 'Outcome'. Always "
            "say the position out loud, then the card: 'In the obstacle slot — The "
            "Tower.' That keeps the structure honest."
        ),
    },
    {
        "title": "5 · Read the cards together",
        "body": (
            "Once each card is named, look at the spread as a single image. Are there "
            "lots of cups? Lots of court cards? Repeated numbers? Patterns at the spread "
            "level often matter more than individual card meanings."
        ),
    },
    {
        "title": "6 · Reversed cards",
        "body": (
            "Reversed doesn't necessarily mean 'opposite'. Often it means 'blocked, "
            "internal, just emerging, or in shadow form'. The Magician reversed isn't "
            "untalented — it's a Magician not yet using the tools."
        ),
    },
    {
        "title": "7 · Name what's missing",
        "body": (
            "Pay attention to entire suits that are absent from a reading. A reading "
            "without Cups in a relationship question is loud. A reading without "
            "Pentacles in a money question is loud."
        ),
    },
    {
        "title": "8 · Land on an action, not a verdict",
        "body": (
            "End every reading with one or two concrete moves you can make this week. "
            "Tarot is best used as a thinking partner — not a fortune-teller giving you "
            "your fate."
        ),
    },
]
