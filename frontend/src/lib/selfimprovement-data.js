/** Static content for the Self Improvement studio's "Better Me" role
 *  presets and the "Resources" page. No backend/LLM needed to render these.
 */
export const BETTER_ROLE_PRESETS = [
  { key: 'communicator', label: 'Communicator' },
  { key: 'friend',       label: 'Friend' },
  { key: 'parent',       label: 'Parent' },
  { key: 'partner',      label: 'Partner / Spouse' },
  { key: 'boss',         label: 'Boss / Manager' },
  { key: 'employee',     label: 'Employee / Teammate' },
  { key: 'listener',     label: 'Listener' },
  { key: 'sibling',      label: 'Sibling / Family member' },
];

// Curated, non-affiliate resources — books, apps, directories, hotlines.
export const SELF_IMPROVEMENT_RESOURCES = [
  { category: 'Communication', name: 'Nonviolent Communication — Marshall Rosenberg', href: 'https://www.cnvc.org/', type: 'Book · Org', focus: 'The foundational framework for honest, non-blaming communication.' },
  { category: 'Communication', name: 'Crucial Conversations — Grenny, Patterson et al.', href: 'https://cruciallearning.com/crucial-conversations-book/', type: 'Book', focus: 'How to talk when stakes, emotions, and disagreement are all high.' },
  { category: 'Self-esteem & self-worth', name: 'Self-Compassion — Kristin Neff', href: 'https://self-compassion.org/', type: 'Book · Site', focus: 'Research-backed practices for talking to yourself like you would a friend.' },
  { category: 'Self-esteem & self-worth', name: 'The Gifts of Imperfection — Brené Brown', href: 'https://brenebrown.com/book/the-gifts-of-imperfection/', type: 'Book', focus: 'Letting go of who you think you\u2019re supposed to be.' },
  { category: 'Boundaries & red flags', name: 'Boundaries — Cloud & Townsend', href: 'https://www.boundariesbooks.com/', type: 'Book', focus: 'Where to draw the line, and how to hold it without guilt.' },
  { category: 'Boundaries & red flags', name: 'National Domestic Violence Hotline', href: 'tel:+18007997233', type: 'Hotline · 24/7', focus: 'Confidential support if a relationship pattern feels unsafe.' },
  { category: 'Therapy & professional support', name: 'Psychology Today — Find a Therapist', href: 'https://www.psychologytoday.com/us/therapists', type: 'Directory', focus: 'Search licensed therapists by specialty, insurance, and location.' },
  { category: 'Therapy & professional support', name: '988 Suicide & Crisis Lifeline (US)', href: 'tel:988', type: 'Hotline · 24/7', focus: 'Call or text 988 for immediate, free, confidential support.' },
  { category: 'Habits & daily growth', name: 'Atomic Habits — James Clear', href: 'https://jamesclear.com/atomic-habits', type: 'Book', focus: 'Small, compounding changes for actually sticking to growth.' },
  { category: 'Habits & daily growth', name: 'Headspace', href: 'https://www.headspace.com/', type: 'App', focus: 'Guided meditation & mindfulness for building self-awareness.' },
  { category: 'Relationships & parenting', name: 'How to Talk So Kids Will Listen — Faber & Mazlish', href: 'https://www.fabermazlish.com/', type: 'Book', focus: 'Practical scripts for calmer, more respectful parent-child talk.' },
  { category: 'Relationships & parenting', name: 'The 5 Love Languages — Gary Chapman', href: 'https://5lovelanguages.com/', type: 'Book · Quiz', focus: 'Understand how you and the people close to you feel loved.' },
];
