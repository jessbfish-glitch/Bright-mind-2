/** Static content for the Animal Kingdom studio — no backend, no LLM calls
 *  needed to render these. Keeps hosting costs at zero for the informational
 *  sections while the interactive AI features route through existing chat.
 */
export const PET_QUICK_ACTIONS = [
  {
    id: 'breed_id',
    title: 'What breed is this?',
    body: 'Upload a photo of a pet and identify the likely breed + look-alikes.',
    mode: 'vision',
    prompt: 'Look at this photo and tell me the most likely breed(s), plus 2 look-alike breeds people often confuse it with. Explain the visual cues you used (ears, muzzle, coat, size) in plain language.',
  },
  {
    id: 'body_language',
    title: 'What is my pet trying to tell me?',
    body: 'Upload a photo or short description; get a body-language read.',
    mode: 'vision',
    prompt: 'Read this pet’s body language: eyes, ears, tail, posture, mouth. Tell me what they are most likely communicating and one thing I could do right now to make them feel safer or happier.',
  },
  {
    id: 'daily_care',
    title: 'Dos & don’ts of care and health',
    body: 'Vet-informed everyday care tips for your species and breed.',
    mode: 'chat',
    prompt: 'Give me a clear DOs and DON’Ts list for daily care and health of my pet. I’ll tell you the species, breed, and age next — tailor it to that.',
  },
  {
    id: 'emergency',
    title: 'Emergency help — online + local',
    body: 'Poison control, 24h vet locators, and warning signs to watch for.',
    mode: 'chat',
    prompt: 'I need emergency help resources for a pet. Give me: 1) top signs it is a real emergency vs. can wait, 2) US ASPCA Animal Poison Control number + Pet Poison Helpline, 3) how to find a 24-hour emergency vet near me right now, 4) a short list of common household items that are toxic. I will share my location after so you can suggest local options.',
  },
];

// Curated national/global links — no affiliate, no tracking; these are
// public phone numbers and org sites the user can trust in an emergency.
export const PET_EMERGENCY_LINKS = [
  { label: 'ASPCA Animal Poison Control',        href: 'tel:+18884264435',                     hint: '$95 consult fee. 24/7.' },
  { label: 'Pet Poison Helpline',                href: 'tel:+18552137634',                     hint: '$85 consult fee. 24/7.' },
  { label: 'AAHA – find an accredited vet', href: 'https://www.aaha.org/hospital-locator/', hint: 'Search accredited hospitals near you.' },
  { label: 'VECCS – 24hr emergency vets',   href: 'https://veccs.org/find-a-facility/',    hint: 'Certified emergency & critical-care.' },
  { label: 'Red Rover – relief funds',      href: 'https://redrover.org/relief/',           hint: 'Grants for urgent vet care.' },
];

// Wildlife facts — quick, share-worthy, no LLM needed.
export const WILDLIFE_FACTS = [
  { animal: 'Octopus',       fact: 'They have three hearts and blue copper-based blood — two hearts pump blood through the gills, one pumps to the body.' },
  { animal: 'Elephant',      fact: 'Elephants greet each other with a specific rumble; matriarchs remember individual calls for 20+ years.' },
  { animal: 'Sea otter',     fact: 'They hold hands while sleeping so they don’t drift apart, and they carry a favorite rock in a chest pouch to crack shells.' },
  { animal: 'Crow',          fact: 'Crows can recognize individual human faces and hold grudges — they teach their young who to avoid.' },
  { animal: 'Axolotl',       fact: 'Axolotls can regrow limbs, spinal cord, heart tissue and parts of their brain. They stay in a juvenile form for life.' },
  { animal: 'Bee',           fact: 'A single foraging bee visits ~2,000 flowers per day. A hive has to visit ~2 million flowers to make one pound of honey.' },
  { animal: 'Bat',           fact: 'Bats pollinate over 500 plant species including bananas, mangoes, and agave (yes — including tequila).' },
  { animal: 'Whale shark',   fact: 'The largest fish alive. Each has a unique spot pattern like a fingerprint used to identify individuals.' },
  { animal: 'Wolf',          fact: 'Pack howls are staggered on different notes so predators think there are more wolves than there really are.' },
  { animal: 'Pangolin',      fact: 'Their scales are made of keratin (like our nails). They’re the most trafficked mammal on earth — all 8 species are protected.' },
  { animal: 'Hummingbird',   fact: 'A ruby-throated hummingbird’s heart beats up to 1,260 times a minute and it can hover, fly backward, and even upside-down.' },
  { animal: 'Cuttlefish',    fact: 'Colorblind, but their skin has photoreceptors — they can perceive and mimic color patterns through their skin itself.' },
];

// Wildlife nonprofits — vetted, well-known orgs.
export const WILDLIFE_NONPROFITS = [
  { name: 'Xerces Society',                 href: 'https://www.xerces.org/donate',           focus: 'Pollinators & invertebrates' },
  { name: 'International Fund for Animal Welfare', href: 'https://www.ifaw.org/',            focus: 'Global wildlife rescue & rehab' },
  { name: 'The Nature Conservancy',         href: 'https://www.nature.org/',                  focus: 'Habitat & land conservation' },
  { name: 'World Wildlife Fund',            href: 'https://www.worldwildlife.org/',           focus: 'Species & ecosystem programs' },
  { name: 'Wildlife SOS',                   href: 'https://wildlifesos.org/',                 focus: 'Rescue in India (bears, elephants)' },
  { name: 'Sea Shepherd',                   href: 'https://seashepherd.org/',                 focus: 'Marine wildlife protection' },
  { name: 'Local wildlife rehabber (search)', href: 'https://www.google.com/search?q=wildlife+rehabber+near+me', focus: 'Find someone licensed near you' },
];

export const VEGAN_WHY = [
  { title: 'Land use',           body: 'Animal agriculture uses ~77% of the world’s farmland but supplies just ~18% of calories. Shifting even one meal a day frees enormous land back for nature.' },
  { title: 'Water',              body: 'Producing 1 kg of beef needs roughly 15,000 L of water. Beans, lentils, and grains need a small fraction of that for the same protein.' },
  { title: 'Emissions',          body: 'Livestock is responsible for roughly 14–19% of global greenhouse-gas emissions — comparable to all transport combined.' },
  { title: 'Animal welfare',     body: 'The vast majority of farmed animals live on factory farms. Cutting demand is one of the highest-leverage ways to reduce suffering.' },
];

export const VEGAN_TIPS = [
  'Start with breakfast — oats, fruit, PB toast, tofu scramble. It’s the easiest meal to swap.',
  'Follow a rule of thumb: “beans + grains + greens + sauce” makes a full meal fast.',
  'Try one new recipe a week for a month; you’ll build a personal rotation of 4 dinners you actually love.',
  'Buy tofu, tempeh, canned beans, and frozen greens as pantry staples — they last, they’re cheap, they’re dinner in 15 minutes.',
  'Fortified soy or oat milk covers most of your calcium, B12, and vitamin D swap.',
  'Take a B12 supplement (or use fortified foods) — it’s the one nutrient plants don’t reliably provide.',
  'Restaurants: search “vegan menu” + your city. Almost every cuisine has strong default-vegan dishes (Ethiopian, Indian, Thai, Mexican, Middle Eastern).',
  'Don’t aim for perfect. “Mostly plants, most days” beats “all-in for a week and quit.”',
];

// Community / homeless-animal + TNR resources.
export const TNR_STEPS = [
  { step: 1, title: 'Trap',   body: 'Use humane box traps (Tomahawk, TruCatch). Line the floor, cover the trap once the cat is inside to reduce stress. Never leave a set trap unattended.' },
  { step: 2, title: 'Neuter', body: 'Take the cat to a low-cost/free clinic (many organizations run TNR-specific days). They’ll spay/neuter, vaccinate, and “ear-tip” the left ear so future trappers know this cat is already fixed.' },
  { step: 3, title: 'Return', body: 'Return the cat to the exact colony/spot they were trapped once they’ve recovered (usually 24–72h). Removing them creates a vacuum other cats fill; returning stabilizes and shrinks the colony over time.' },
];

export const TNR_FAQ = [
  { q: 'Why not just adopt them out?',        a: 'Feral cats aren’t socialized to humans and generally don’t thrive indoors. Kittens young enough can often be socialized, and friendly strays can be adopted — TNR is the answer specifically for truly feral adults.' },
  { q: 'Do TNR colonies actually shrink?',     a: 'Yes. Sustained TNR reduces colony size over years because no new litters are born, and existing cats stop the fights and yowling that come with mating. Well-managed colonies also outcompete unfixed newcomers.' },
  { q: 'What if I can’t afford surgery?', a: 'Almost every US metro has a free or low-cost TNR clinic. Alley Cat Allies’ feral-friendly directory is a great starting point.' },
  { q: 'Is trapping cruel?',                  a: 'Done right (short exposure, covered trap, warm/quiet holding, vet within 24h), it’s far kinder than leaving cats to breed, fight, and die of preventable disease.' },
];

// ── Dog-specific resources ─────────────────────────────────────────────
// Grouped by category for the PetsPage "Dog resources" card. Real,
// well-known orgs only — no affiliate links, no tracking.
export const DOG_RESOURCES = [
  // Training & behavior
  { category: 'Training & behavior', name: 'AKC GoodDog Helpline', href: 'https://www.akc.org/dog-training/gooddog-helpline/', focus: 'On-demand certified trainer chat & video, 24/7.' },
  { category: 'Training & behavior', name: 'Fear Free Pets', href: 'https://fearfreepets.com/', focus: 'Low-stress, fear-free training & vet-visit techniques.' },
  { category: 'Training & behavior', name: 'Certification Council for Professional Dog Trainers', href: 'https://www.ccpdt.org/dog-trainer-search/', focus: 'Find a certified trainer near you.' },
  { category: 'Training & behavior', name: 'Puppy socialization checklist (AVSAB)', href: 'https://avsab.org/wp-content/uploads/2018/03/Puppy_Socialization_Position_Statement_Download_-_10-3-14.pdf', focus: 'Vet-behaviorist guidance on the critical socialization window.' },
  // Breed & adoption
  { category: 'Breed & adoption', name: 'AKC Breed Explorer', href: 'https://www.akc.org/dog-breeds/', focus: 'Full breed profiles — temperament, size, exercise needs.' },
  { category: 'Breed & adoption', name: 'Petfinder — dogs near you', href: 'https://www.petfinder.com/dog/dogs-near-me/', focus: 'Search adoptable dogs by breed, size, and age.' },
  { category: 'Breed & adoption', name: 'National breed rescue network', href: 'https://www.akc.org/clubs-delegates/breed-clubs-organizations/rescue-network/', focus: 'Find a rescue dedicated to a specific breed.' },
  // Health & nutrition
  { category: 'Health & nutrition', name: 'AAHA Canine Vaccination Guidelines', href: 'https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/', focus: 'What shots, when, and why — vet-authored.' },
  { category: 'Health & nutrition', name: 'Dog food recall tracker', href: 'https://www.dogfoodadvisor.com/dog-food-recalls/', focus: 'Live-updated recall list, checked daily.' },
  { category: 'Health & nutrition', name: 'WSAVA Global Nutrition Guidelines', href: 'https://wsava.org/global-guidelines/global-nutrition-guidelines/', focus: 'Vet-vetted feeding & weight guidance for any breed.' },
  { category: 'Health & nutrition', name: 'Pet Poison Helpline — toxin list', href: 'https://www.petpoisonhelpline.com/pet-safety-tips/', focus: 'Foods, plants & meds that are dangerous for dogs.' },
  // Advocacy & rescue
  { category: 'Advocacy & rescue', name: 'Best Friends Animal Society', href: 'https://bestfriends.org/', focus: 'No-kill shelter network, adoption + volunteering.' },
  { category: 'Advocacy & rescue', name: 'The Grey Muzzle Organization', href: 'https://www.greymuzzle.org/', focus: 'Grants supporting senior shelter dogs.' },
  { category: 'Advocacy & rescue', name: 'Dogs Trust', href: 'https://www.dogstrust.org.uk/', focus: 'UK-based welfare, rehoming & advice.' },
];

// Quick, shareable dog training/behavior tips — no LLM needed.
export const DOG_TRAINING_TIPS = [
  'Reward the instant the good behavior happens — dogs connect consequences to actions within about 1–2 seconds.',
  'Keep training sessions short (5–10 min) and end on a win; long drilling sessions cause frustration, not learning.',
  'A tired dog isn\u2019t always a well-behaved dog — mental enrichment (puzzle feeders, scent games) tires them out as much as a walk.',
  'Ignore/redirect instead of punishing fear-based behavior (barking at strangers, hiding) — punishment adds fear on top of fear.',
  'Socialize puppies to sounds, surfaces, and (calm) strangers before 16 weeks — this window shapes lifelong confidence.',
  'Loose-leash walking starts with rewarding "check-ins" (the dog glancing back at you), not just correcting pulling.',
  'Separation anxiety usually needs gradual desensitization (leaving for seconds, then minutes) — not just "more exercise."',
  'A growl is information, not defiance — back off, figure out the trigger, and build trust before pushing through it.',
];

export const COMMUNITY_RESOURCES = [
  { name: 'Alley Cat Allies',              href: 'https://www.alleycat.org/resources/how-to-help-community-cats-a-step-by-step-guide-to-tnr/', focus: 'National TNR authority + feral-friendly vet directory' },
  { name: 'Neighborhood Cats',             href: 'https://www.neighborhoodcats.org/',   focus: 'How-to guides, trap loans, workshops' },
  { name: 'Best Friends Animal Society',   href: 'https://bestfriends.org/',            focus: 'Shelters, adoption, sanctuary' },
  { name: 'PetSmart Charities — grants', href: 'https://petsmartcharities.org/',   focus: 'Grants for local rescues' },
  { name: 'Petfinder — shelters near you', href: 'https://www.petfinder.com/animal-shelters-and-rescues/search/', focus: 'Find a shelter to volunteer or adopt' },
  { name: 'The Humane Society of the US',   href: 'https://www.humanesociety.org/',      focus: 'Advocacy + policy' },
];
