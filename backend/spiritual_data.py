"""Phase 15: spiritual / archetype / animal-guide data.

Contains:
  - QUIZ_QUESTIONS: 25 MBTI-influenced quiz questions, each with 4 answers
    that score on the 4 MBTI axes (E/I, S/N, T/F, J/P) AND 6 archetype-cluster
    scores (sage, mystic, warrior, healer, lover, magician).
  - MBTI_TYPES: 16 types with names + descriptions + rarity flag.
  - ARCHETYPES: 120+ Carolyn-Myss-style archetypes with brief meaning.
  - ANIMAL_GUIDES: 75 animals with Dolores R. Gray totem meanings.
  - score_quiz() and pick_animal_guide() helpers.
"""
from __future__ import annotations
from typing import Dict, List, Tuple
import random

# ──────────────────────────────────────────────────────────────────────
# MBTI
# ──────────────────────────────────────────────────────────────────────
MBTI_TYPES = {
    'INFJ': {'name': 'Advocate',     'rarity': 0.015, 'flag': 'rarest',  'desc': 'Deep empathy, idealism, quiet conviction. The visionary counselor.'},
    'INFP': {'name': 'Mediator',     'rarity': 0.045, 'flag': '',        'desc': 'Idealistic, value-driven, imaginative. The poet-soul.'},
    'ENFJ': {'name': 'Protagonist',  'rarity': 0.025, 'flag': '',        'desc': 'Charismatic leader who lifts others. The teacher.'},
    'ENFP': {'name': 'Campaigner',   'rarity': 0.081, 'flag': '',        'desc': 'Enthusiastic, creative, free spirit. The catalyst.'},
    'INTJ': {'name': 'Architect',    'rarity': 0.021, 'flag': '',        'desc': 'Strategic, independent, long-game thinker. The mastermind.'},
    'INTP': {'name': 'Logician',     'rarity': 0.033, 'flag': '',        'desc': 'Inventive, theoretical, endlessly curious. The systems-thinker.'},
    'ENTJ': {'name': 'Commander',    'rarity': 0.018, 'flag': '',        'desc': 'Bold, imaginative, will-driven leader. The general.'},
    'ENTP': {'name': 'Debater',      'rarity': 0.032, 'flag': '',        'desc': 'Quick-witted, idea-juggling, devil\u2019s advocate. The provocateur.'},
    'ISTJ': {'name': 'Logistician',  'rarity': 0.116, 'flag': '',        'desc': 'Practical, fact-minded, reliable. The steward.'},
    'ISFJ': {'name': 'Defender',     'rarity': 0.138, 'flag': '',        'desc': 'Warm, protective, deeply loyal. The caretaker.'},
    'ESTJ': {'name': 'Executive',    'rarity': 0.087, 'flag': '',        'desc': 'Organizer, traditionalist, gets things done. The administrator.'},
    'ESFJ': {'name': 'Consul',       'rarity': 0.120, 'flag': '',        'desc': 'Sociable, caring, harmony-keeper. The host.'},
    'ISTP': {'name': 'Virtuoso',     'rarity': 0.054, 'flag': '',        'desc': 'Hands-on, observant, bold tinkerer. The craftsman.'},
    'ISFP': {'name': 'Adventurer',   'rarity': 0.088, 'flag': '',        'desc': 'Quiet artist with a fierce inner compass.'},
    'ESTP': {'name': 'Entrepreneur', 'rarity': 0.043, 'flag': '',        'desc': 'Energetic, perceptive, lives in the moment. The doer.'},
    'ESFP': {'name': 'Entertainer',  'rarity': 0.085, 'flag': '',        'desc': 'Spontaneous, generous, magnetic. The performer.'},
}

# Map MBTI → primary archetype affinity (key from ARCHETYPES below).
# INFJ default to 'Sage' as the rarest pairing.
MBTI_TO_ARCHETYPE = {
    'INFJ': 'Mystic',       'INFP': 'Poet',          'ENFJ': 'Mentor',     'ENFP': 'Visionary',
    'INTJ': 'Alchemist',    'INTP': 'Sage',          'ENTJ': 'Ruler',      'ENTP': 'Magician',
    'ISTJ': 'Guardian',     'ISFJ': 'Caregiver',     'ESTJ': 'Judge',      'ESFJ': 'Healer',
    'ISTP': 'Artisan',      'ISFP': 'Lover',         'ESTP': 'Pioneer',    'ESFP': 'Performer',
}

# ──────────────────────────────────────────────────────────────────────
# ARCHETYPES — abbreviated descriptions; the LLM expands at read time.
# Drawn from Caroline Myss's Sacred Contracts index per user.
# ──────────────────────────────────────────────────────────────────────
_RAW_ARCHETYPES = """
Addict|The seeker of escape and the wrestler with attachment
Advocate|The voice for those who cannot speak for themselves
Alchemist|The transformer who turns base experience into wisdom
Angel|The pure messenger and unconditional helper
Anima|The inner feminine principle in any psyche
Animus|The inner masculine principle in any psyche
Artisan|The skilled maker who finds meaning in craft
Artist|The channel for beauty and creative truth
Ascetic|The renouncer of comforts in pursuit of clarity
Athlete|The body-as-discipline; the embodied warrior
Avenger|The one who corrects deep wrongs, sometimes at cost
Beggar|The teacher of humility and dependence
Boss|The organizer, the one who carries the weight of others
Bully|The shadow of the warrior; misused force
Caregiver|The nurturer who tends to others' wholeness
Cenobite|The one who finds the divine in shared community
Wounded Child|The carrier of early hurts that still shape the present
Magical Child|The believer in possibility and enchantment
Nature Child|The one bonded to wilderness and creature
Eternal Child|Refuses to grow up; both light and shadow
Divine Child|The pure, untouched soul-essence
Orphan Child|The self-reliant survivor of abandonment
Clown|The truth-teller hidden behind laughter
Companion|The faithful walker beside another's journey
Creator|The bringer-forth of new worlds
Crone|The wise elder woman at the edge of mystery
Crusader|The fighter for a holy cause
Damsel|The one who waits to be rescued; shadow asks why
Destroyer|The clearer of what must end
Detective|The seeker of hidden truths
Devotee|The faithful one whose love is total
Dilettante|The lover of surfaces; the dabbler
Disciple|The student of a master
Don Juan|The eternal seducer; charm as armor
Engineer|The builder-of-solutions; the practical mind
Exorcist|The cleanser of unwanted forces
Father|The protector-provider; the structure-giver
Femme Fatale|The dangerous beauty
Gambler|The risk-taker who courts fate
Giver|The generous open hand
God|The masculine creative principle
Goddess|The feminine creative principle
Guide|The one who shows the path
Guardian|The protector of what's precious
Healer|The mender of bodies, hearts, or worlds
Hedonist|The pleasure-seeker; sensory wisdom or its shadow
Hero|The one who answers the call and returns transformed
Hermit|The withdrawn searcher for inner wisdom
Individualist|The path-of-one; the refuser of crowds
Joker|The trickster who reveals through play
Judge|The discerner of right and wrong
King|The benevolent sovereign
Knight|The honor-bound servant
Liberator|The breaker of chains
Lover|The one whose path is union and devotion
Magician|The wielder of will to shape reality
Maiden|The unawakened feminine; the springtime self
Martyr|The one who suffers for others; a hard light
Mediator|The keeper of peace between sides
Mentor|The teacher of the next one in line
Messiah|The bringer of redemption
Miser|The hoarder; the one who confuses things with safety
Monk|The contemplative ascetic of practice
Mother|The deep nurturer
Mystic|The one whose contact is with the unseen
Networker|The web-weaver of community
Nun|The vowed contemplative
Perfectionist|The pursuer of flawlessness; can become its own prison
Performer|The one who comes alive on stage
Persona|The mask the world sees
Penitent|The one whose dark past drives them to seek redemption
Pioneer|The first-foot into new territory
Poet|The one who finds the soul of language
Priest|The holder of sacred ceremony
Prince|The heir; the one in formation
Prophet|The voice of the future
Queen|The sovereign feminine
Rebel|The rule-breaker for justice
Rescuer|The one who saves others; shadow: codependence
Ruler|The seat of order
Saboteur|The inner voice that undermines; once heard, becomes ally
Sage|The wise one who has earned slow knowing
Saint|The one whose love overflows
Samaritan|The roadside helper
Scribe|The keeper of records
Seducer|The artist of attraction
Seeker|The one who keeps walking
Self|The integrated whole
Servant|The one who washes the feet of others
Shadow|The disowned parts; the dark mirror
Shape-shifter|The one who changes form to meet the moment
Shaman|The one who walks between worlds
Slave|The owned self; awareness asks: by what?
Spinster|The unpartnered woman who keeps her own counsel
Storyteller|The keeper of meaning through narrative
Student|The eternal beginner
Teacher|The transmitter of knowing
Thief|The one who takes; shadow of the magician
Trickster|The chaos that reveals truth
Vampire|The drainer of life-force; calls us to boundaries
Victim|The one whose narrative is harm; awakening: agency
Virgin|The undefiled; the autonomous self
Visionary|The seer of what's coming
Waif|The vulnerable innocent; emphasizes the stakes
Warrior|The disciplined force for what matters
Witch|The wild-knowing woman; reclaiming her power
Wizard|The masculine magician
Wounded Healer|The one whose own wound becomes medicine
""".strip()

ARCHETYPES: List[Dict] = []
for line in _RAW_ARCHETYPES.split('\n'):
    name, meaning = line.split('|', 1)
    ARCHETYPES.append({'name': name.strip(), 'meaning': meaning.strip()})
ARCHETYPES_BY_NAME = {a['name']: a for a in ARCHETYPES}

# ──────────────────────────────────────────────────────────────────────
# ANIMAL GUIDES (Dolores R. Gray totem set, user-provided)
# ──────────────────────────────────────────────────────────────────────
_RAW_ANIMALS = """
Alligator|Maternal, revenge oriented, quickness, aggression, stealth, efficiency, basic survival instincts.
Ant|Group minded, determination, patient, active, purposeful, unity, self sacrifice and industrious.
Anteater|Lethargy, curiosity, nosiness, ability to smell out trouble, rooting around for solutions, finding the lost.
Antelope|Active, agile, jumpiness, keen eyesight, survival, willing to sacrifice, mental clarity, intuitive, protective.
Armadillo|Safety, grounded, sensitivity to attack, strong boundaries, trusting, reclusive, neutral, peaceful.
Badger|Courage, aggressive, healer, problems relating to others, energy conduit, determined, focused, confident.
Bat|Rebirth, longevity, secrecy, initiation, good listener, long life, illusion, journeying, inner depth.
Bear|Industrious, instinctive, healing, power, sovereignty, guardian of the world, watcher, courage, will power, self-preservation, introspection, and great strength.
Beaver|Determined, strong-willed, builder, overseer, dreamer, protector, motion, subconscious.
Bee|Organized, industrial, productive, wise, community, celebration, fertility, sweetness, defensiveness, obsessive nature, enjoys life.
Boar|A very powerful totem — prosperity, spiritual strength, organized, balanced complacency and activity, fearless.
Buffalo|Sacredness, life, great strength, abundance, gratitude, consistency, blessings, stability.
Bull|Insight into the past, fertility, raw expression, rushing into things, confidence, strength, provision.
Butterfly|Metamorphosis, transformation, balance, grace, ability to accept change, lightness, soul, vulnerability.
Caribou|Traveler, mobility, preference to be nomadic, adaptability to adversity, sensitivity, guidance, surety.
Cat|Guardianship, detachment, sensuality, mystery, magic, independence, astute, watchful.
Cougar|Leadership, loyalty, courage, taking responsibility, foresight, sensing danger, awareness.
Cow|Love of home, community, contentment, joy, easy going, patience, grounded, fertility.
Coyote|Trickster, intelligence, stealth, wisdom and folly, guile, innocence, skill.
Crab|Good luck, moves sideways, savvy, unorthodox, relaxed, cycles.
Crane|Solitude, justice, longevity, independent, intelligent, vigilant, focus.
Crocodile|Ensuring your emotions are displayed accurately and appropriately.
Crow|Magical, shape shifting, change, creativity, spiritual strength, energy, higher perspective.
Deer|Compassion, peace, intellectual, gentle, caring, kind, subtlety, gracefulness, femininity, innocence.
Dog|Noble, faithful, loyal, teaching, protection, guidance, obedience, sensory perception.
Dove|Cross-world communication, spirit messenger, peace, gentleness, love.
Dragonfly|Flighty and carefree, strong imagination, higher aspirations.
Duck|Water energy, helper of seers, affectionate, community oriented, can clearly see and deal with emotions.
Eagle|Divine spirit, sacrifice, connection to creator, intelligence, renewal, courage, illumination, healing, freedom.
Elk|Strength, agility, pride, majestic, independence, purification, nobility, sensual.
Falcon|New beginnings, adventure, passionate, leadership, rising above, guardianship, superiority, prophecy.
Fish|Graceful, slyness, open-minded, quick to change one’s mind, fertility, good luck, happiness.
Fox|Cunning, agility, quick-witted, diplomacy, wildness, feminine magic of camouflage and shape-shifting.
Frog|Water, cleansing, rebirth, sensitivity, medicine, hidden beauty, peace, adaptability, metamorphosis.
Gazelle|Awareness, speed, grace, eagerness, lightness, overcomes vulnerability, alert.
Goat|Surefootedness, stubbornness, independence, diligence, aloofness, virility, sturdiness.
Goose|Self-demanding, reliable, prudent, rigid, vigilance, parenthood, productive, teamwork, fellowship.
Grasshopper|Good luck, abundance, forward, progressive, virtuous, forward thinking, creative.
Grouse|Personal power, enlightenment.
Hawk|Messenger, intuition, victory, healing, nobility, recollection, cleansing, visionary power, guardianship.
Heron|Aggressive, self-determined, self-reliant, multi-tasking, balanced, calm, present, independent.
Horse|Freedom, stamina, mobility, the land, travel, power, freedom, grace, nobility.
Hummingbird|Messenger, timelessness, healing, warrior, energy, vitality, infinity, affection, playfulness.
Jaguar|Chaos, shape-shifter, aggressiveness, power, confidence, manifestation, breath.
Lion|Family, strength, energy, courage, guardian, protector, ferocity, authority.
Lizard|Conservation, vision, self-protection, hidden defenses, shrewdness, variation.
Lynx|Keeper of secrets, guardian, listener, guide, aware, intuitive, unconventional.
Meerkat|Community, precise vision, good boundaries, lively, courageous, intuition, heart energy.
Mole|Sensitivity, guidance, searching, extended senses, underworld, hidden treasure, digger.
Moose|Headstrong, longevity, steadfastness, wisdom, self-esteem, primal feminine energy.
Mouse|Innocence, scrutiny, order, organizer, eye for details, grounded, super-aware, temerity.
Opossum|Smart, clever, sensible, grounded, group-minded, proper use of deception, strategic, surprising.
Otter|Playful, friendly, dynamic, joy, helpfulness, sharing, love of young.
Owl|Wisdom, deception, intuition, insight, messenger, mystery, freedom, secrets, stealth, vision.
Ox|Sacrifice, chastity, faith, humble, self-denial, enduring, strong, magical.
Panther|Protection, hidden emotions, introspection, caution, careful decisions, multi-dimensional, dark and light.
Pelican|Resilient, unselfish, rising above, friendliness, responsible, safety, camaraderie, bounty.
Porcupine|Innocence, companionship, trust, curious, imagination, good-natured, non-interference.
Prairie Dog|Swiftness, industrious, constructive, preparedness, common goals, retreat, family, digger.
Puma|Companion on journeys to other worlds, grace, silent power.
Quail|Group-work, team play, creator of harmony, group tolerance, protectiveness toward children.
Rabbit|Fertility, artistic, in motion, hyper vigilant, joyful, lives by own wits, steps through fear.
Raccoon|Curiosity, disguise, explorer, secret, night vision, cleanliness, dexterity, seeker.
Ram|Stoic, sensitive, persevering, curious, imaginative, new beginnings, change, life force.
Rat|Fertility, stealth, scavenging, intelligence, enjoys luxury, wealth, success, drive.
Raven|Magical, introspective, self-realized, courageous, transformational, messenger, psychic, divination.
Roadrunner|Mental agility, speed, opportunistic, multi-tasking, energy, busy, accomplishment.
Rooster|Persistence, honesty, strength, flamboyant, upward reaching, eager, cocky, watchful.
Salmon|Proud, intense, confident, wisdom, inspiration, can swim upstream, rebirth, determined, spiritual desire.
Scorpion|Transforming, strong, inspiring, chaotic, passionate, altered perception, death and rebirth, seduction.
Seagull|Versatility, loud, easy-going nature, creativity, laziness, resourceful, opportunistic, freedom.
Seal|Love, longing, dilemma, active imagination, creativity, protection during change, dreamer, good luck.
Skunk|Reputation, presence, strength, demands respect, sensual, steady, pacifism, taking your time.
Snake|Impulsive, primal energy, shrewdness, rebirth, transformation, initiation, wisdom.
Spider|Balance, wisdom, creativity, communication, networker, cyclical, crafty, fate, protection.
Squirrel|Planner, gatherer, preparedness, awareness, sociable, playful, energy, prudence, resourceful.
Stag|Lord of the forest, masculine power of regeneration, signs.
Swan|Grace, balance and innocence, soul, love, beauty, elegance, transformation, dreams.
Toad|Inner strength, luck, self-examination.
Turkey|Generosity, life-giver, sharer, abundance, blessings, pride, virility, sacrifice.
Turtle|Nurturer, shy, protecting, patience, strength, innocence, endurance, longevity.
Weasel|Strength, energy, ingenuity, stealth, wild, ferocious, aggressive, commanding.
Whale|Wisdom, provider, intelligence, kindness, deeper awareness, nurturing, navigator, communication.
Wolf|Loyalty, perseverance, success, intuition, spirit, appetite for freedom, can be a loner.
Woodpecker|Sensitive, protective, devotion, prophecy, progress, determination, balance, communication.
Zebra|Clarity, motion, individuality, balance, illusion, instinct, free, wild, communal, playful, social.
""".strip()

ANIMAL_GUIDES: List[Dict] = []
for line in _RAW_ANIMALS.split('\n'):
    if '|' not in line:
        continue
    name, meaning = line.split('|', 1)
    ANIMAL_GUIDES.append({'name': name.strip(), 'meaning': meaning.strip()})
ANIMALS_BY_NAME = {a['name']: a for a in ANIMAL_GUIDES}

# ──────────────────────────────────────────────────────────────────────
# QUIZ
# ──────────────────────────────────────────────────────────────────────
# Each question has 4 options. Each option scores on:
#   mbti: dict of MBTI letter weights, e.g. {'I': 2} or {'E': 1, 'N': 1}
#   archetype_keys: list of archetype names this option pulls toward
#   animal_traits: list of trait words used for animal-guide matching

QUIZ_QUESTIONS: List[Dict] = [
    # 1
    {'q': 'At a party where you barely know anyone, you naturally:',
     'a': [
         {'t': 'Find one person and have a long deep conversation', 'mbti': {'I': 2, 'F': 1}, 'archetype_keys': ['Mystic','Mediator'], 'animal_traits': ['quiet','listener']},
         {'t': 'Float between groups, making everyone feel seen',     'mbti': {'E': 2, 'F': 1}, 'archetype_keys': ['Performer','Networker','Joker'], 'animal_traits': ['social','playful']},
         {'t': 'Observe quietly, then leave early',                  'mbti': {'I': 2, 'T': 1}, 'archetype_keys': ['Hermit','Sage','Detective'], 'animal_traits': ['watchful','solitude']},
         {'t': 'Talk shop or debate ideas with someone interesting', 'mbti': {'E': 1, 'N': 1, 'T': 1}, 'archetype_keys': ['Sage','Magician','Debater'], 'animal_traits': ['intelligent','curious']},
     ]},
    # 2
    {'q': 'A close friend is going through something hard. You:',
     'a': [
         {'t': 'Sit with them in it, no advice — just presence',     'mbti': {'F': 2, 'I': 1}, 'archetype_keys': ['Healer','Caregiver','Wounded Healer'], 'animal_traits': ['nurturing','patient']},
         {'t': 'Help them see the bigger pattern',                    'mbti': {'N': 2, 'T': 1}, 'archetype_keys': ['Sage','Mentor','Visionary'], 'animal_traits': ['wisdom','foresight']},
         {'t': 'Take concrete action — bring food, run errands',     'mbti': {'S': 2, 'F': 1}, 'archetype_keys': ['Servant','Caregiver','Samaritan'], 'animal_traits': ['grounded','protective']},
         {'t': 'Make them laugh, lift the mood',                      'mbti': {'E': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Joker','Performer','Trickster'], 'animal_traits': ['playful','joy']},
     ]},
    # 3
    {'q': 'When you imagine your truest self, you see:',
     'a': [
         {'t': 'A solitary figure on a mountain — wisdom-seeking',    'mbti': {'I': 2, 'N': 1}, 'archetype_keys': ['Hermit','Sage','Mystic','Monk'], 'animal_traits': ['solitude','wisdom']},
         {'t': 'A leader in front of a crowd — voice and vision',     'mbti': {'E': 2, 'J': 1}, 'archetype_keys': ['Ruler','Mentor','Crusader','Prophet'], 'animal_traits': ['leadership','authority']},
         {'t': 'An artist in a studio — making something true',        'mbti': {'I': 1, 'N': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Artist','Poet','Creator','Visionary'], 'animal_traits': ['creativity','transformation']},
         {'t': 'A warrior in motion — protecting what matters',        'mbti': {'T': 1, 'J': 1}, 'archetype_keys': ['Warrior','Guardian','Knight','Avenger'], 'animal_traits': ['courage','strength']},
     ]},
    # 4
    {'q': 'Your most painful pattern is:',
     'a': [
         {'t': 'Giving so much I disappear',                          'mbti': {'F': 2, 'J': 1}, 'archetype_keys': ['Martyr','Rescuer','Servant','Caregiver'], 'animal_traits': ['sacrifice','nurturing']},
         {'t': 'Overthinking until I freeze',                         'mbti': {'I': 1, 'N': 2}, 'archetype_keys': ['Perfectionist','Saboteur','Hermit'], 'animal_traits': ['watchful','reclusive']},
         {'t': 'Running from intimacy when it gets real',             'mbti': {'I': 1, 'P': 2}, 'archetype_keys': ['Wanderer','Rebel','Don Juan','Shape-shifter'], 'animal_traits': ['freedom','elusive']},
         {'t': 'Pushing too hard and burning out',                    'mbti': {'E': 1, 'T': 1, 'J': 2}, 'archetype_keys': ['Warrior','Athlete','Crusader','Perfectionist'], 'animal_traits': ['strength','intensity']},
     ]},
    # 5
    {'q': 'Magic, for you, is:',
     'a': [
         {'t': 'Real and quietly woven through everything',           'mbti': {'N': 2, 'F': 1, 'I': 1}, 'archetype_keys': ['Mystic','Shaman','Witch','Wizard'], 'animal_traits': ['intuitive','mystery']},
         {'t': 'A useful frame for psychology and growth',            'mbti': {'T': 2, 'N': 1}, 'archetype_keys': ['Alchemist','Sage','Magician'], 'animal_traits': ['transformation','wisdom']},
         {'t': 'What I make with my own hands',                       'mbti': {'S': 1, 'P': 1, 'T': 1}, 'archetype_keys': ['Artisan','Creator','Engineer'], 'animal_traits': ['builder','industrious']},
         {'t': 'A beautiful story to live inside',                    'mbti': {'F': 2, 'P': 1}, 'archetype_keys': ['Storyteller','Poet','Devotee'], 'animal_traits': ['imagination','grace']},
     ]},
    # 6
    {'q': 'In a tough conversation, you instinctively:',
     'a': [
         {'t': 'Mediate — find what each side actually needs',        'mbti': {'F': 1, 'J': 1, 'N': 1}, 'archetype_keys': ['Mediator','Diplomat','Mentor'], 'animal_traits': ['balanced','peace']},
         {'t': 'Cut to the truth, even if it stings',                 'mbti': {'T': 2, 'J': 1}, 'archetype_keys': ['Judge','Truth-teller','Crone','Warrior'], 'animal_traits': ['clarity','direct']},
         {'t': 'Listen long before saying anything',                  'mbti': {'I': 2, 'F': 1}, 'archetype_keys': ['Sage','Mystic','Healer'], 'animal_traits': ['listener','patient']},
         {'t': 'Crack a joke to release the tension',                 'mbti': {'E': 1, 'P': 2}, 'archetype_keys': ['Joker','Clown','Trickster'], 'animal_traits': ['playful','clever']},
     ]},
    # 7
    {'q': 'Your ideal day off:',
     'a': [
         {'t': 'Alone with a book, a cup of tea, no phone',           'mbti': {'I': 2, 'N': 1}, 'archetype_keys': ['Hermit','Sage','Mystic'], 'animal_traits': ['solitude','introspection']},
         {'t': 'Wandering somewhere new with no plan',                'mbti': {'P': 2, 'N': 1}, 'archetype_keys': ['Seeker','Pioneer','Wanderer','Pioneer'], 'animal_traits': ['freedom','adventure']},
         {'t': 'Friends, music, food, motion',                        'mbti': {'E': 2, 'F': 1, 'P': 1}, 'archetype_keys': ['Performer','Lover','Hedonist'], 'animal_traits': ['playful','social']},
         {'t': 'Building or fixing something tangible',               'mbti': {'S': 2, 'T': 1, 'P': 1}, 'archetype_keys': ['Artisan','Engineer','Creator'], 'animal_traits': ['builder','industrious']},
     ]},
    # 8
    {'q': 'What people don’t see about you:',
     'a': [
         {'t': 'How deeply I feel underneath the calm',               'mbti': {'F': 2, 'I': 1}, 'archetype_keys': ['Mystic','Mediator','Poet'], 'animal_traits': ['emotional','depth']},
         {'t': 'How much I’ve already thought it through',           'mbti': {'N': 2, 'T': 1, 'J': 1}, 'archetype_keys': ['Sage','Alchemist','Strategist'], 'animal_traits': ['wisdom','foresight']},
         {'t': 'How tired the caretaking makes me',                   'mbti': {'F': 2, 'J': 1}, 'archetype_keys': ['Caregiver','Wounded Healer','Martyr'], 'animal_traits': ['nurturing','sacrifice']},
         {'t': 'How wild I actually am underneath',                    'mbti': {'P': 2, 'N': 1}, 'archetype_keys': ['Rebel','Trickster','Witch','Shaman'], 'animal_traits': ['wild','transformation']},
     ]},
    # 9
    {'q': 'When someone wrongs you, your gut response is:',
     'a': [
         {'t': 'Try to understand why they did it',                   'mbti': {'F': 1, 'N': 1, 'I': 1}, 'archetype_keys': ['Mediator','Sage','Healer'], 'animal_traits': ['compassion','patient']},
         {'t': 'Set a hard boundary, then move on',                    'mbti': {'T': 2, 'J': 1}, 'archetype_keys': ['Warrior','Guardian','Judge'], 'animal_traits': ['strength','boundaries']},
         {'t': 'Quietly cut them out',                                'mbti': {'I': 2, 'J': 1}, 'archetype_keys': ['Hermit','Spinster','Crone'], 'animal_traits': ['solitude','watchful']},
         {'t': 'Use it as material — write it, sing it, make art',    'mbti': {'N': 1, 'P': 1, 'F': 1}, 'archetype_keys': ['Artist','Poet','Storyteller'], 'animal_traits': ['transformation','creativity']},
     ]},
    # 10
    {'q': 'In love, you most need:',
     'a': [
         {'t': 'Someone who sees the unseen part of me',              'mbti': {'F': 2, 'N': 1}, 'archetype_keys': ['Lover','Mystic','Devotee'], 'animal_traits': ['emotional','depth']},
         {'t': 'Someone who challenges and grows me',                 'mbti': {'T': 1, 'N': 1, 'J': 1}, 'archetype_keys': ['Mentor','Sage','Alchemist'], 'animal_traits': ['intelligent','transformation']},
         {'t': 'Someone steady I can build a life with',              'mbti': {'S': 2, 'J': 2}, 'archetype_keys': ['Guardian','Father','Mother'], 'animal_traits': ['steady','grounded']},
         {'t': 'Someone wild who keeps it interesting',               'mbti': {'P': 2, 'E': 1}, 'archetype_keys': ['Lover','Rebel','Pioneer'], 'animal_traits': ['freedom','adventure']},
     ]},
    # 11
    {'q': 'The compliment that hits hardest is:',
     'a': [
         {'t': 'You really understood me.',                           'mbti': {'F': 2, 'I': 1}, 'archetype_keys': ['Healer','Mystic','Mediator'], 'animal_traits': ['compassion','listener']},
         {'t': 'You’re always thinking three steps ahead.',           'mbti': {'N': 2, 'T': 1, 'J': 1}, 'archetype_keys': ['Visionary','Sage','Alchemist'], 'animal_traits': ['foresight','wisdom']},
         {'t': 'You’re the strongest person I know.',                'mbti': {'T': 2, 'J': 1}, 'archetype_keys': ['Warrior','Guardian','Athlete'], 'animal_traits': ['strength','endurance']},
         {'t': 'You make life feel magical.',                         'mbti': {'F': 1, 'P': 1, 'N': 1}, 'archetype_keys': ['Magician','Artist','Performer'], 'animal_traits': ['transformation','wonder']},
     ]},
    # 12
    {'q': 'Your relationship to rules:',
     'a': [
         {'t': 'I follow most; structure helps me thrive',            'mbti': {'J': 2, 'S': 1}, 'archetype_keys': ['Guardian','Servant','Judge'], 'animal_traits': ['grounded','steady']},
         {'t': 'I question them all and break the ones that don’t serve', 'mbti': {'P': 2, 'N': 1}, 'archetype_keys': ['Rebel','Liberator','Pioneer'], 'animal_traits': ['freedom','independent']},
         {'t': 'I rewrite them quietly when no one’s looking',        'mbti': {'I': 1, 'P': 1, 'T': 1}, 'archetype_keys': ['Trickster','Magician','Shape-shifter'], 'animal_traits': ['cunning','adaptable']},
         {'t': 'I obey rules of nature, not of people',               'mbti': {'I': 1, 'N': 1, 'P': 1}, 'archetype_keys': ['Shaman','Mystic','Witch'], 'animal_traits': ['wild','intuitive']},
     ]},
    # 13
    {'q': 'Pick the image that calls you:',
     'a': [
         {'t': 'A candlelit room with old books',                     'mbti': {'I': 2, 'N': 1, 'J': 1}, 'archetype_keys': ['Sage','Scribe','Hermit','Wizard'], 'animal_traits': ['wisdom','introspection']},
         {'t': 'A windswept cliff above the sea',                     'mbti': {'I': 1, 'N': 1, 'P': 1}, 'archetype_keys': ['Mystic','Prophet','Wanderer'], 'animal_traits': ['freedom','vision']},
         {'t': 'A bustling kitchen full of laughter',                 'mbti': {'E': 2, 'S': 1, 'F': 1}, 'archetype_keys': ['Mother','Caregiver','Host'], 'animal_traits': ['nurturing','community']},
         {'t': 'A workshop full of half-built things',                'mbti': {'I': 1, 'S': 1, 'T': 1, 'P': 1}, 'archetype_keys': ['Artisan','Engineer','Creator','Alchemist'], 'animal_traits': ['builder','industrious']},
     ]},
    # 14
    {'q': 'You feel most alive when:',
     'a': [
         {'t': 'You’re helping someone you love through something hard', 'mbti': {'F': 2, 'J': 1}, 'archetype_keys': ['Healer','Caregiver','Wounded Healer'], 'animal_traits': ['nurturing','compassion']},
         {'t': 'You’re alone somewhere wild',                         'mbti': {'I': 2, 'N': 1, 'P': 1}, 'archetype_keys': ['Mystic','Hermit','Shaman','Seeker'], 'animal_traits': ['solitude','wild']},
         {'t': 'You’re creating something only you could make',       'mbti': {'N': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Artist','Poet','Visionary','Creator'], 'animal_traits': ['creativity','transformation']},
         {'t': 'You’re fighting for something that matters',          'mbti': {'T': 1, 'J': 1, 'F': 1}, 'archetype_keys': ['Warrior','Crusader','Liberator','Advocate'], 'animal_traits': ['strength','courage']},
     ]},
    # 15
    {'q': 'When you walk into a room, you check:',
     'a': [
         {'t': 'The emotional temperature — who needs what',          'mbti': {'F': 2, 'N': 1}, 'archetype_keys': ['Empath','Healer','Mediator'], 'animal_traits': ['emotional','intuitive']},
         {'t': 'The exits and the threats',                            'mbti': {'S': 1, 'T': 1, 'J': 1}, 'archetype_keys': ['Warrior','Guardian','Detective'], 'animal_traits': ['watchful','protective']},
         {'t': 'The most interesting person to talk to',              'mbti': {'E': 2, 'N': 1}, 'archetype_keys': ['Networker','Seeker','Magician'], 'animal_traits': ['social','curious']},
         {'t': 'The textures, light, vibe',                            'mbti': {'N': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Artist','Poet','Aesthete'], 'animal_traits': ['sensitivity','grace']},
     ]},
    # 16
    {'q': 'A truth you keep relearning:',
     'a': [
         {'t': 'Loving people doesn’t mean rescuing them',            'mbti': {'F': 2, 'N': 1}, 'archetype_keys': ['Rescuer','Wounded Healer','Caregiver'], 'animal_traits': ['compassion','boundaries']},
         {'t': 'My fear is a map, not a verdict',                      'mbti': {'N': 1, 'T': 1, 'I': 1}, 'archetype_keys': ['Seeker','Sage','Warrior'], 'animal_traits': ['courage','wisdom']},
         {'t': 'Slow is faster than fast',                             'mbti': {'I': 1, 'S': 1, 'J': 1}, 'archetype_keys': ['Sage','Monk','Crone'], 'animal_traits': ['patient','steady']},
         {'t': 'I can survive what I thought would end me',            'mbti': {'F': 1, 'T': 1, 'J': 1}, 'archetype_keys': ['Survivor','Warrior','Phoenix','Wounded Healer'], 'animal_traits': ['endurance','rebirth']},
     ]},
    # 17
    {'q': 'On a scale of solo ↔ swarm, you operate:',
     'a': [
         {'t': 'Mostly solo, by deep choice',                          'mbti': {'I': 3}, 'archetype_keys': ['Hermit','Sage','Wanderer'], 'animal_traits': ['solitude']},
         {'t': 'Solo but with one or two anchors',                     'mbti': {'I': 2, 'F': 1}, 'archetype_keys': ['Mystic','Companion','Devotee'], 'animal_traits': ['loyal','introspective']},
         {'t': 'In a small pack',                                      'mbti': {'E': 1, 'F': 1, 'J': 1}, 'archetype_keys': ['Mentor','Guardian','Mother'], 'animal_traits': ['family','protective']},
         {'t': 'In the swarm, energizing it',                          'mbti': {'E': 3}, 'archetype_keys': ['Performer','Networker','Joker'], 'animal_traits': ['social','community']},
     ]},
    # 18
    {'q': 'When you think about death:',
     'a': [
         {'t': 'I feel it makes life sweeter',                         'mbti': {'F': 1, 'N': 1, 'P': 1}, 'archetype_keys': ['Poet','Hedonist','Lover'], 'animal_traits': ['grace','life-force']},
         {'t': 'I plan for it; legacy matters',                        'mbti': {'J': 2, 'T': 1}, 'archetype_keys': ['Father','Mother','Ruler','Guardian'], 'animal_traits': ['steady','protective']},
         {'t': 'I see it as transformation, not ending',               'mbti': {'N': 2, 'F': 1}, 'archetype_keys': ['Mystic','Alchemist','Shaman','Phoenix'], 'animal_traits': ['transformation','rebirth']},
         {'t': 'I avoid the topic',                                    'mbti': {'S': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Eternal Child','Hedonist','Performer'], 'animal_traits': ['joy','playful']},
     ]},
    # 19
    {'q': 'Picking a totem feels right because:',
     'a': [
         {'t': 'I’ve always felt drawn to a certain creature',         'mbti': {'N': 1, 'F': 1, 'I': 1}, 'archetype_keys': ['Mystic','Shaman','Seeker'], 'animal_traits': ['intuitive']},
         {'t': 'I’m curious what mirror it would show me',             'mbti': {'N': 2, 'P': 1}, 'archetype_keys': ['Seeker','Detective','Sage'], 'animal_traits': ['curious','intelligent']},
         {'t': 'I want strength I can lean on',                        'mbti': {'T': 1, 'J': 1, 'S': 1}, 'archetype_keys': ['Warrior','Guardian','Athlete'], 'animal_traits': ['strength','grounded']},
         {'t': 'I just like animals',                                  'mbti': {'F': 1, 'P': 1, 'S': 1}, 'archetype_keys': ['Companion','Nature Child'], 'animal_traits': ['playful','grounded']},
     ]},
    # 20
    {'q': 'Your relationship to your own anger:',
     'a': [
         {'t': 'Slow to rise, scorched-earth when it does',            'mbti': {'I': 1, 'T': 1, 'J': 1}, 'archetype_keys': ['Avenger','Warrior','Crone'], 'animal_traits': ['intensity','strength']},
         {'t': 'Quick spark, fast forgiveness',                        'mbti': {'E': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Performer','Lover','Joker'], 'animal_traits': ['playful','passionate']},
         {'t': 'I usually swallow it',                                 'mbti': {'I': 2, 'F': 1, 'J': 1}, 'archetype_keys': ['Martyr','Servant','Wounded Healer'], 'animal_traits': ['sacrifice','steady']},
         {'t': 'I make it into something — art, action, change',      'mbti': {'N': 1, 'P': 1, 'F': 1}, 'archetype_keys': ['Alchemist','Liberator','Artist'], 'animal_traits': ['transformation','creativity']},
     ]},
    # 21
    {'q': 'The body part where you carry tension:',
     'a': [
         {'t': 'Shoulders — I hold everyone’s weight',                'mbti': {'F': 2, 'J': 1}, 'archetype_keys': ['Caregiver','Martyr','Mother'], 'animal_traits': ['nurturing','sacrifice']},
         {'t': 'Jaw — I bite back the things I want to say',           'mbti': {'I': 1, 'F': 1}, 'archetype_keys': ['Mediator','Servant','Wounded Healer'], 'animal_traits': ['steady','restrained']},
         {'t': 'Chest — grief and longing settle there',               'mbti': {'F': 2, 'N': 1, 'I': 1}, 'archetype_keys': ['Mystic','Poet','Lover'], 'animal_traits': ['emotional','depth']},
         {'t': 'Gut — I sense things before I know things',            'mbti': {'N': 2, 'F': 1}, 'archetype_keys': ['Prophet','Mystic','Shaman'], 'animal_traits': ['intuitive','sensing']},
     ]},
    # 22
    {'q': 'Pick one teacher figure who shaped you:',
     'a': [
         {'t': 'A wise older woman — grandmother, teacher, aunt',     'mbti': {'F': 1, 'N': 1}, 'archetype_keys': ['Crone','Wise Woman','Mother','Sage'], 'animal_traits': ['wisdom','nurturing']},
         {'t': 'A father figure who showed me discipline',             'mbti': {'T': 1, 'J': 1, 'S': 1}, 'archetype_keys': ['Father','Warrior','Mentor'], 'animal_traits': ['strength','steady']},
         {'t': 'A wild artist who broke the rules',                    'mbti': {'N': 1, 'P': 1, 'F': 1}, 'archetype_keys': ['Rebel','Artist','Magician'], 'animal_traits': ['wild','creativity']},
         {'t': 'A trickster friend who showed me the absurd',           'mbti': {'E': 1, 'P': 2}, 'archetype_keys': ['Trickster','Joker','Fool'], 'animal_traits': ['playful','cunning']},
     ]},
    # 23
    {'q': 'Your relationship with secrets:',
     'a': [
         {'t': 'I am the vault; people tell me everything',            'mbti': {'I': 1, 'F': 1, 'J': 1}, 'archetype_keys': ['Confidante','Healer','Mediator'], 'animal_traits': ['listener','loyal']},
         {'t': 'I keep my own and rarely share',                       'mbti': {'I': 2, 'T': 1}, 'archetype_keys': ['Hermit','Sage','Crone'], 'animal_traits': ['solitude','watchful']},
         {'t': 'I find them out — I see what people hide',             'mbti': {'N': 1, 'T': 1, 'P': 1}, 'archetype_keys': ['Detective','Spy','Magician'], 'animal_traits': ['observant','cunning']},
         {'t': 'I have none and few — I live out loud',                'mbti': {'E': 1, 'F': 1, 'P': 1}, 'archetype_keys': ['Performer','Truth-teller','Storyteller'], 'animal_traits': ['social','flamboyant']},
     ]},
    # 24
    {'q': 'Where do you do your best thinking:',
     'a': [
         {'t': 'Walking outside',                                       'mbti': {'N': 1, 'P': 1, 'I': 1}, 'archetype_keys': ['Seeker','Wanderer','Mystic'], 'animal_traits': ['freedom','introspective']},
         {'t': 'In a hot shower or bath',                              'mbti': {'F': 1, 'I': 1, 'N': 1}, 'archetype_keys': ['Mystic','Poet','Lover'], 'animal_traits': ['intuitive','transformation']},
         {'t': 'At a desk with a structured plan',                     'mbti': {'J': 2, 'T': 1}, 'archetype_keys': ['Strategist','Engineer','Scribe'], 'animal_traits': ['organized','focused']},
         {'t': 'Talking it out with someone',                          'mbti': {'E': 2, 'F': 1}, 'archetype_keys': ['Networker','Mediator','Mentor'], 'animal_traits': ['social','communicator']},
     ]},
    # 25
    {'q': 'If you could send one message to your younger self:',
     'a': [
         {'t': 'You’re going to be loved more than you can imagine',  'mbti': {'F': 2, 'I': 1}, 'archetype_keys': ['Healer','Wounded Healer','Lover'], 'animal_traits': ['nurturing','compassion']},
         {'t': 'Trust your weird — it’s the whole point',             'mbti': {'P': 1, 'N': 2}, 'archetype_keys': ['Artist','Rebel','Visionary'], 'animal_traits': ['creativity','independent']},
         {'t': 'You’re stronger than you know',                        'mbti': {'T': 2, 'J': 1}, 'archetype_keys': ['Warrior','Survivor','Phoenix'], 'animal_traits': ['strength','endurance']},
         {'t': 'Slow down, you’re not late',                           'mbti': {'I': 1, 'F': 1, 'J': 1}, 'archetype_keys': ['Sage','Crone','Monk'], 'animal_traits': ['patient','steady']},
     ]},
]


def score_quiz(answers: List[int]) -> Dict:
    """answers: list of integers (0-3) one per question, in question order.
    Returns mbti type, primary + supporting archetypes, animal guide."""
    if len(answers) != len(QUIZ_QUESTIONS):
        raise ValueError(f'Expected {len(QUIZ_QUESTIONS)} answers, got {len(answers)}')
    mbti_score = {'E': 0, 'I': 0, 'S': 0, 'N': 0, 'T': 0, 'F': 0, 'J': 0, 'P': 0}
    arch_score: Dict[str, int] = {}
    trait_score: Dict[str, int] = {}
    for i, qa in enumerate(answers):
        opt = QUIZ_QUESTIONS[i]['a'][qa]
        for k, v in (opt.get('mbti') or {}).items():
            mbti_score[k] += v
        for name in (opt.get('archetype_keys') or []):
            arch_score[name] = arch_score.get(name, 0) + 1
        for t in (opt.get('animal_traits') or []):
            trait_score[t.lower()] = trait_score.get(t.lower(), 0) + 1
    # Resolve MBTI letter pairs
    mbti = ''
    for a, b in [('E','I'),('S','N'),('T','F'),('J','P')]:
        mbti += a if mbti_score[a] >= mbti_score[b] else b
    # Pick primary archetype: blend quiz votes with MBTI affinity (bonus to MBTI's mapped archetype).
    mbti_pick = MBTI_TO_ARCHETYPE.get(mbti)
    if mbti_pick:
        arch_score[mbti_pick] = arch_score.get(mbti_pick, 0) + 3
    if not arch_score:
        primary = mbti_pick or 'Seeker'
    else:
        primary = max(arch_score.items(), key=lambda kv: kv[1])[0]
    # Supporting: next 2-3 with at least 1 vote, excluding primary.
    supporting = sorted(
        [k for k in arch_score if k != primary],
        key=lambda k: arch_score[k],
        reverse=True,
    )[:3]
    # Animal guide: score each animal by overlap of meaning-text words with trait_score.
    animal = pick_animal_guide(trait_score)
    return {
        'mbti': mbti,
        'mbti_meta': MBTI_TYPES.get(mbti),
        'primary_archetype': ARCHETYPES_BY_NAME.get(primary, {'name': primary, 'meaning': ''}),
        'supporting_archetypes': [
            ARCHETYPES_BY_NAME.get(n, {'name': n, 'meaning': ''})
            for n in supporting
        ],
        'animal_guide': animal,
        'mbti_axes': mbti_score,
        'archetype_scores': arch_score,
        'trait_scores': trait_score,
    }


def pick_animal_guide(trait_scores: Dict[str, int]) -> Dict:
    if not trait_scores:
        return ANIMAL_GUIDES[random.randint(0, len(ANIMAL_GUIDES) - 1)]
    # Score each animal by how many of its meaning-words appear in trait_scores.
    best = None
    best_score = -1
    for a in ANIMAL_GUIDES:
        words = [w.strip().lower() for w in a['meaning'].replace(',', ' ').replace('.', ' ').split()]
        score = sum(trait_scores.get(w, 0) for w in words)
        if score > best_score:
            best = a
            best_score = score
    return best or ANIMAL_GUIDES[0]
