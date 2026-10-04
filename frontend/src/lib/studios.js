/* Studios — the top-level information architecture.
   6 studios. Some studios contain multiple sub-modes (Writing groups Journal/
   Fiction/Memoir; Analysis groups Analyze/Vision/PDF). Each studio carries:
   - accent color (tight palette: gold / lime / red / teal)
   - 15+ curated prompts per sub-mode
   - the conversation modes it owns (used to filter "Your projects" lists)
   - a short `bullets` list used on the Studios Home cards for onboarding
*/
import {
  MessageSquare, Feather, Megaphone, HeartHandshake, Sparkles,
  BookOpen, Eye, FileText, Image as ImageIcon, ScrollText, Moon, Music,
  PawPrint, ShoppingBag, Compass, CalendarClock, Newspaper, Wallet, ScanFace,
  Library, Droplet,
} from 'lucide-react';

const CHAT_PROMPTS = [
  'Plan my next week — 5 tasks, rough time-blocks, what to defer.',
  'Help me decide between two job offers. I’ll give you the trade-offs.',
  'Explain a concept I’m about to name like I’m smart but new to it.',
  'Brainstorm 20 names for a new project / pet / band / business.',
  'Roast my morning routine constructively.',
  'Translate this paragraph into plain English without losing nuance.',
  'Coach me through a hard email I need to write.',
  'Be my devil’s advocate on a decision I’m considering.',
  'Give me three angles I haven’t thought of on a problem I’ll describe.',
  'Help me prep for a meeting — questions, talking points, fallback.',
  'What’s the steel-man case for a position I disagree with?',
  'Recommend a 7-day reading list on a topic I’ll name.',
  'Help me draft a polite “no” to something I shouldn’t take on.',
  'Quick gut-check: is this idea solving a real problem or a fake one?',
  'Rewrite my message so it sounds confident but not arrogant.',
];

const JOURNAL_PROMPTS = [
  'Today I felt… (let me start, then ask me what to dig into next).',
  'A thing I’m carrying that nobody knows about.',
  'A small moment from today that I want to remember.',
  'The hardest decision I made this week and what it cost me.',
  'Something I keep avoiding and why.',
  'A version of me from three years ago — what would they say to me now?',
  'Today’s tiny wins (no matter how small).',
  'A person I’m thinking about and what I owe them or don’t.',
  'A pattern I’m noticing in how I react to a specific kind of stress.',
  'A boundary I held this week, or one I should have held.',
  'A sentence I overheard that’s sticking with me.',
  'A body-scan check-in: what hurts, what’s open, what’s tight.',
  'Three things I’m grateful for that aren’t the usual three.',
  'The story I’m telling myself about this situation — is it true?',
  'A photo or song I want to anchor today around.',
];

const FICTION_PROMPTS = [
  'Two strangers stuck in an airport at 3am after every flight is grounded.',
  'A retired locksmith hears a knock at a door that hasn’t opened in 40 years.',
  'Open with a sentence that makes the reader uneasy without saying why.',
  'A character realizes they’ve been the unreliable narrator the whole time.',
  'Write a scene entirely in dialogue — no action lines.',
  'A perfect day that goes slightly wrong, then very wrong, then weirdly right.',
  'A protagonist who can taste lies. Set the first scene at dinner.',
  'A small town that votes on the weather each Monday.',
  'A second-person scene about coming home to a place that’s changed.',
  'Two siblings clearing out their parent’s house, finding a third name on a deed.',
  'A noir scene in a city you’ve never been to, in a season you don’t like.',
  'Open on the protagonist already lying. Don’t let us know it’s a lie yet.',
  'A 500-word ghost story set entirely inside an elevator.',
  'A character who hates someone they shouldn’t — and why.',
  'A scene that turns on a single object the reader doesn’t notice at first.',
];

const MEMOIR_PROMPTS = [
  'The smell of my grandmother’s house and what it brings back.',
  'A car I rode in often and a conversation I had inside it.',
  'The job I had that taught me the most and the worst.',
  'A meal I will never eat the same way again.',
  'A song that was playing when something important happened.',
  'The friendship that ended without a fight.',
  'The first time I lied to my parents successfully — and what it cost.',
  'A teacher who saw something in me before I did.',
  'A place I’ve outgrown, written without nostalgia.',
  'A moment I changed my mind about something I was sure of.',
  'A picture of me as a kid — what I now know they didn’t.',
  'The fight I keep relitigating in my head.',
  'Three Christmases I remember in different homes.',
  'A version of me my closest friend doesn’t know.',
  'A small kindness from a stranger I’ve never forgotten.',
];

const ARTICLE_PROMPTS = [
  'Explain a topic I\u2019ll name to a smart reader who knows nothing about it yet.',
  'A clear how-to write-up for something I do that people always ask me about.',
  'An opinion piece arguing a position I actually hold — steel-manned, not strawmanned.',
  'A comparison piece: two options, the honest trade-offs, a clear recommendation.',
  'A myth-busting article on a topic I\u2019ll name — what people get wrong and why.',
  'A first-person account of something I learned the hard way, written for others.',
  'A round-up: the 7 best resources/tools/ideas on a topic, with why each made the cut.',
  'A short explainer on a news story or concept, written for someone with 2 minutes.',
  'A "what I wish I knew before" piece on a decision, purchase, or life stage.',
  'An interview-style Q&A on a topic I\u2019ll name, questions and answers both.',
  'A step-by-step guide with numbered sections and a clear takeaway at the end.',
  'A think-piece connecting two things that don\u2019t obviously belong together.',
  'A plain-English breakdown of a complicated document, law, or process.',
  'A profile piece on a person, place, or idea I\u2019ll describe.',
  'A concise briefing memo: what happened, why it matters, what\u2019s next.',
];

const AD_PROMPTS = [
  '15-second TikTok script for an indie coffee brand whose roast level is “just dark enough to sound serious”.',
  'Three headlines for a meal kit that promises “dinner before the toddler melts down”.',
  'Print ad for a public library — emotional, not informational. Headline + subhead + one-line body.',
  'A Black Friday email for a small business that doesn’t want to do Black Friday.',
  'Instagram carousel (5 frames) introducing a sleep app to people who say they don’t need an app.',
  'Radio spot (30s) for an EV charging network — make the future sound already boring (in a good way).',
  'Out-of-home billboard for a city’s public transit, aimed at people who only drive.',
  'LinkedIn ad for a B2B accounting tool, but make it feel like a love letter to numbers.',
  'Pre-roll YouTube ad (6s, non-skippable) for a language-learning app. One joke, one CTA.',
  'A teaser campaign for a product launch where we can’t say the product name yet.',
  'Rebrand brief: a 90-year-old hardware store wants to feel like itself, just online.',
  'Three captions for a hiking boot brand whose users are mostly first-time hikers.',
  'TV spot script (30s) for a credit union, no actors, just typography and music.',
  'Non-profit fundraiser email where guilt is forbidden.',
  'Spotify audio ad (15s) for meal-prep delivery aimed at night-shift workers.',
];

const ANALYZE_PROMPTS = [
  'Paste a recent argument with a partner / friend / parent and ask what each side is really afraid of.',
  'A text exchange where someone went quiet — read between the lines.',
  'A long email from a colleague — what’s the real ask under the words?',
  'A passive-aggressive message — decode it and draft 2 grounded responses.',
  'A breakup conversation — spot the patterns and what each person was protecting.',
  'A work conflict with a manager — power dynamics, escalation tactics, the kindest path forward.',
  'A confusing message from a family member — what unspoken history is loaded in this?',
  'A group chat that got heated — who is regulating, who is dysregulating?',
  'A first date debrief — was the chemistry real or projected?',
  'A misunderstanding I keep replaying — give me 3 alternative interpretations.',
  'My therapist said this thing — unpack what they might have meant.',
  'A defensive reply I sent. What was I protecting?',
  'A friend’s message I can’t tell if it’s funny or hurtful. Help me read it cleanly.',
  'A boundary I tried to set that didn’t land — why?',
  'A reconciliation that felt incomplete — what didn’t we actually say?',
];

const VISION_PROMPTS = [
  'Describe everything you see, then tell me what surprises you about it.',
  'What’s the emotional tone of this image and what visual cues create it?',
  'Identify everything in this photo and label them on a list.',
  'Read any text visible in this image (signs, labels, handwriting).',
  'Estimate when and where this photo might have been taken and why.',
  'What’s the focal point of this composition and why does it work — or not?',
  'Critique this design / layout / outfit / room — honest, specific, kind.',
  'Is this product photo “good”? Tell me what would make it sell better.',
  'Translate any non-English text in this image into English.',
  'Identify the plant / animal / object in the image and tell me how to care for it.',
  'Give me 5 caption ideas for this photo, in different tones.',
  'What’s the architectural style here and what era does it come from?',
  'Describe this scene as if it were a film still — what’s the movie?',
  'If a stranger took this photo, what were they trying to remember?',
  'Suggest an illustration style that would make a great companion to this image.',
];

const PDF_PROMPTS = [
  'Summarize this in 5 bullets I could read in 60 seconds.',
  'Pull out every action item with deadlines.',
  'Explain the most jargon-heavy paragraph in plain English.',
  'List the assumptions this document makes — stated and unstated.',
  'Make a glossary of key terms used here.',
  'What questions would a skeptical reader ask after reading this?',
  'Compare this document to a typical one in its category — what stands out?',
  'Generate a one-page executive summary I can send to a busy stakeholder.',
  'Extract every name, organization, and date in a clean table.',
  'Pull out the strongest sentence and explain why it lands.',
  'Make a study guide with 10 questions and answers.',
  'Turn the core argument into a short Twitter / LinkedIn thread.',
  'Tell me what’s MISSING from this document.',
  'Translate the conclusion into a 4-year-old’s vocabulary.',
  'Identify any logical fallacies or weak claims.',
];

const IMAGINE_PROMPTS = [
  'A cozy reading nook with a soft cushion, warm lamp, and books, watercolor style.',
  'A retro 1980s travel poster for a fictional moon colony.',
  'A black cat sleeping on a stack of vintage books, oil painting feel, dramatic lighting.',
  'A futuristic Tokyo street market at 2 a.m., neon reflected in puddles.',
  'A botanical illustration of a plant that doesn’t exist, scientific accuracy.',
  'Minimalist logo for a small bakery called “Morning Bird” — sans serif, single color.',
  'A storybook illustration of a fox going home from work.',
  'A maximalist Wes Anderson interior — pastel pinks, perfect symmetry.',
  'A photoreal product shot of a hand-poured candle, soft natural light.',
  'A studio portrait of an elderly woman laughing, 85mm lens, shallow depth of field.',
  'A dreamy double-exposure of a forest and a face.',
  'A graphic poster for a jazz quartet, mid-century print, bold geometric shapes.',
  'A children’s book cover for a story about a brave squirrel.',
  'A surreal floating island with a single lighthouse, soft pastel sky.',
  'A line drawing of a hand reaching toward a paper crane, ink on cream paper.',
];

/* Studios definition.
   accentVar: CSS var name (without --) used for hero / left borders / chips.
   shimmer: when true, headline elements use the gold-shimmer gradient.
   bullets: 3 short onboarding lines shown on the Studios Home card.
*/
export const STUDIOS = [
  {
    key: 'library',
    label: 'Personal Library',
    tagline: 'Everything you\u2019ve ever saved, in one place',
    description: 'Every conversation, reading, report, and project you\u2019ve saved across BrightMind \u2014 searchable, chronological, yours.',
    bullets: [
      'Every saved item from every studio, newest first',
      'Search and filter by studio in one place',
      'Jump straight back in, or clean up what you don\u2019t need',
    ],
    icon: Library,
    accentVar: 'gold',
    shimmer: true,
    convModes: [],
    subModes: [
      { key: 'library', label: 'Personal Library', mode: 'chat', genre: null, icon: Library, prompts: [] },
    ],
    customRoute: '/studio/library',
  },
  {
    key: 'chat',
    label: 'Chat',
    tagline: 'Ask anything',
    description: 'Quick answers, decisions, drafts — the everyday assistant.',
    bullets: [
      'Ask anything — planning, drafting, research, quick decisions',
      'Switch between GPT, Claude, and Gemini models anytime',
      'Every chat saves automatically to your history',
    ],
    icon: MessageSquare,
    accentVar: 'gold',
    shimmer: true,
    convModes: ['chat'],
    subModes: [
      { key: 'chat', label: 'Chat', mode: 'chat', genre: null, icon: MessageSquare, prompts: CHAT_PROMPTS },
    ],
  },
  {
    key: 'writing',
    label: 'Writing Studio',
    tagline: 'Journal · Fiction · Memoir · Article',
    description: 'Reflect, invent, remember, explain — your voice on the page.',
    bullets: [
      'Journal privately with voice dictation and photo attachments',
      'Write longform fiction with character sheets & continuity tracking',
      'Turn real memories into polished memoir prose, or draft a clear article',
    ],
    icon: Feather,
    accentVar: 'pop-lime',
    shimmer: false,
    convModes: ['journal', 'story'],
    subModes: [
      { key: 'journal', label: 'Journal',  mode: 'journal', genre: null,       icon: BookOpen, prompts: JOURNAL_PROMPTS },
      { key: 'fiction', label: 'Fiction',  mode: 'story',   genre: 'fiction',  icon: Feather,  prompts: FICTION_PROMPTS },
      { key: 'memoir',  label: 'Memoir',   mode: 'story',   genre: 'memoir',   icon: ScrollText, prompts: MEMOIR_PROMPTS },
      { key: 'article', label: 'Article',  mode: 'story',   genre: 'article',  icon: Newspaper, prompts: ARTICLE_PROMPTS },
    ],
  },
  {
    key: 'ad',
    label: 'Ad Studio',
    tagline: 'Headlines, scripts, campaigns',
    description: 'Generate copy, scripts, and visual direction with a senior creative director.',
    bullets: [
      'Generate headlines, scripts, and full campaign concepts',
      'Get multiple creative variations per brief',
      'Built for every screen — social, video, print, and audio',
    ],
    icon: Megaphone,
    accentVar: 'pop-red',
    shimmer: false,
    convModes: ['ad'],
    subModes: [
      { key: 'ad', label: 'Ad Gen', mode: 'ad', genre: null, icon: Megaphone, prompts: AD_PROMPTS },
    ],
  },
  {
    key: 'analysis',
    label: 'Analysis Studio',
    tagline: 'Conversations, images, documents',
    description: 'Decode messages, read images, summarize PDFs — see what you couldn’t before.',
    bullets: [
      'Decode tricky texts & conversations with a trauma-informed read',
      'Upload photos for instant Vision analysis and OCR',
      'Summarize and Q&A any PDF document',
    ],
    icon: HeartHandshake,
    accentVar: 'pop-teal',
    shimmer: false,
    convModes: ['analyze', 'vision', 'pdf'],
    subModes: [
      { key: 'analyze', label: 'Conversations', mode: 'analyze', genre: null, icon: HeartHandshake, prompts: ANALYZE_PROMPTS },
      { key: 'vision',  label: 'Images',        mode: 'vision',  genre: null, icon: Eye,            prompts: VISION_PROMPTS },
      { key: 'pdf',     label: 'Documents',     mode: 'pdf',     genre: null, icon: FileText,       prompts: PDF_PROMPTS },
    ],
  },
  {
    key: 'imagine',
    label: 'Imagine Studio',
    tagline: 'AI image generation',
    description: 'Sketch ideas with OpenAI gpt-image-1 or Gemini Nano Banana.',
    bullets: [
      'Generate images with OpenAI or Gemini Nano Banana',
      'Refine results with natural-language follow-up prompts',
      'Great for moodboards, illustrations, and concept art',
    ],
    icon: Sparkles,
    accentVar: 'gold-bright',
    shimmer: true,
    convModes: ['image'],
    subModes: [
      { key: 'image', label: 'Generate', mode: 'image', genre: null, icon: ImageIcon, prompts: IMAGINE_PROMPTS },
    ],
  },
  {
    key: 'tarot',
    label: 'Tarot Studio',
    tagline: 'Learn · Pull a reading · Interpret your pull',
    description: 'Study the Rider–Waite–Smith deck, pull spreads with AI interpretation, or enter cards you drew IRL.',
    bullets: [
      'Learn the 78-card deck at your own pace',
      'Pull a real spread with AI-guided interpretation',
      'Get your natal star chart and spirit-archetype quiz',
    ],
    icon: Moon,
    accentVar: 'pop-red',
    shimmer: false,
    convModes: ['tarot'],
    // Tarot Studio is a custom page (not the generic StudioPage prompt list),
    // so we use a single placeholder subMode here just so filters work.
    subModes: [
      { key: 'tarot', label: 'Tarot', mode: 'tarot', genre: null, icon: Moon, prompts: [] },
    ],
    customRoute: '/studio/tarot',
  },
  {
    key: 'songwriting',
    label: 'Music Studio',
    tagline: 'Lyrics · AI Music · Music Video · Notation',
    description: 'Write lyrics by genre + era + mood, turn them into a full song, build a music video treatment, or compose on a real staff — all things music, one place.',
    bullets: [
      'Write lyrics by era, genre, and mood',
      'Compose real sheet music in the Notation Studio',
      'Draft a full music video treatment for your song',
    ],
    icon: Music,
    accentVar: 'pop-red',
    shimmer: false,
    convModes: ['songwriting', 'music_video'],
    subModes: [
      { key: 'songwriting', label: 'Music Studio', mode: 'songwriting', genre: null, icon: Music, prompts: [] },
    ],
    customRoute: '/studio/songwriting',
  },
  {
    key: 'animalkingdom',
    label: 'Animal Kingdom',
    tagline: 'Pets · Wildlife · Community',
    description: 'Care for the pets you love, learn wild-animal facts, and help homeless and feral animals with real resources.',
    bullets: [
      'Identify breeds, decode body language, and get daily care tips',
      'Learn fascinating wildlife facts and conservation info',
      'Find real resources for rescue, TNR, and fostering',
    ],
    icon: PawPrint,
    accentVar: 'pop-lime',
    shimmer: false,
    convModes: ['chat'],
    subModes: [
      { key: 'animalkingdom', label: 'Animal Kingdom', mode: 'chat', genre: null, icon: PawPrint, prompts: [] },
    ],
    customRoute: '/studio/animalkingdom',
  },
  {
    key: 'shopping',
    label: 'Shopping',
    tagline: 'Products · Compare',
    description: 'Decode ingredients & recalls, and settle any this-vs-that question fast.',
    bullets: [
      'Decode ingredients, recalls, and hidden health concerns',
      'Settle any this-vs-that shopping decision fast',
      'Your full skincare world now lives in its own Skin Studio',
    ],
    icon: ShoppingBag,
    accentVar: 'pop-red',
    shimmer: false,
    convModes: ['chat'],
    subModes: [
      { key: 'shopping', label: 'Shopping', mode: 'chat', genre: null, icon: ShoppingBag, prompts: [] },
    ],
    customRoute: '/studio/shopping',
  },
  {
    key: 'selfimprovement',
    label: 'Self Improvement',
    tagline: 'Overall Perspective · Red Flags · Daily Encouragement · Better Me · Resources',
    description: 'Take stock of everything you’ve shared across the app — communication style, self-awareness, self-esteem, and where to grow next.',
    bullets: [
      'See your communication style and self-awareness patterns',
      'Get an honest, compassionate read on your red flags',
      'Track your growth over time with saved snapshots',
    ],
    icon: Compass,
    accentVar: 'pop-teal',
    shimmer: false,
    convModes: [],
    subModes: [
      { key: 'selfimprovement', label: 'Self Improvement', mode: 'chat', genre: null, icon: Compass, prompts: [] },
    ],
    customRoute: '/studio/selfimprovement',
  },
  {
    key: 'schedule',
    label: 'Reminders & Schedule',
    tagline: 'Calendar · Reminders · Alarms',
    description: 'Quick-add events and reminders in plain English, see them on a calendar or agenda, and get real alarms — even when this tab isn’t open.',
    bullets: [
      'Quick-add events and reminders in plain English',
      'See everything on a calendar or agenda view',
      'Get real push-notification alarms, even with the tab closed',
    ],
    icon: CalendarClock,
    accentVar: 'pop-lime',
    shimmer: false,
    convModes: [],
    subModes: [
      { key: 'schedule', label: 'Reminders & Schedule', mode: 'chat', genre: null, icon: CalendarClock, prompts: [] },
    ],
    customRoute: '/studio/schedule',
  },
  {
    key: 'financial',
    label: 'Financial Studio',
    tagline: 'Bill Breakdown · Budget Helper · Resources',
    description: 'Decode confusing bills, build a real budget from your numbers, and find free financial help — no judgment, just clarity.',
    bullets: [
      'Break down any bill line-by-line and spot overcharges',
      'Get a personalized budget plan from your actual income & expenses',
      'Find free credit counseling, debt relief, and assistance resources',
    ],
    icon: Wallet,
    accentVar: 'pop-teal',
    shimmer: false,
    convModes: ['chat'],
    subModes: [
      { key: 'financial', label: 'Financial Studio', mode: 'chat', genre: null, icon: Wallet, prompts: [] },
    ],
    customRoute: '/studio/financial',
  },
  {
    key: 'faceanalysis',
    label: 'Face Analysis',
    tagline: '227 tests · 18 zones · one deep report',
    description: 'Share up to 5 photos for a deep, zone-by-zone AI face report — entertainment and self-improvement only, never medical or a beauty score.',
    bullets: [
      'A full 227-test, 18-zone breakdown from your own photos',
      'Photos are analyzed once, then never stored — only your report is saved',
      'Feeds straight into your Skin Studio and Makeup & Color Workspace',
    ],
    icon: ScanFace,
    accentVar: 'pop-teal',
    shimmer: false,
    convModes: [],
    subModes: [
      { key: 'faceanalysis', label: 'Face Analysis', mode: 'chat', genre: null, icon: ScanFace, prompts: [] },
    ],
    customRoute: '/studio/faceanalysis',
  },
  {
    key: 'skinstudio',
    label: 'Skin Studio',
    tagline: 'My Skin · My Products · My Routine',
    description: 'Your whole skincare world: a personalized plan, the products you actually use, your AM/PM routine, and your Face Analysis results in one place.',
    bullets: [
      'Get a real skin plan from a quick quiz + optional photo',
      'Track the products you use and build your AM/PM routine',
      'See your Face Analysis skin + color findings linked right here',
    ],
    icon: Droplet,
    accentVar: 'pop-red',
    shimmer: false,
    convModes: ['chat'],
    subModes: [
      { key: 'skinstudio', label: 'Skin Studio', mode: 'chat', genre: null, icon: Droplet, prompts: [] },
    ],
    customRoute: '/studio/skinstudio',
  },
];
export const STUDIO_BY_KEY = Object.fromEntries(STUDIOS.map((s) => [s.key, s]));

export function studioForMode(mode) {
  return STUDIOS.find((s) => s.convModes.includes(mode));
}
