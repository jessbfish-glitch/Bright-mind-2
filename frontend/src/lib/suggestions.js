/* Parses the hidden `<!-- bm-suggestions ... -->` block out of an assistant
   message and returns { cleanText, suggestions: string[] }.

   The block format (produced by SUGGESTIONS_INSTRUCTION on the backend) is:

     <!-- bm-suggestions
     - first suggestion
     - second suggestion
     ...
     -->

   - Regex tolerates trailing whitespace / a stray sentence after the closing -->.
   - Multiple blocks: only the last one is used (later blocks override earlier).
*/

const SUGGESTIONS_RE_GLOBAL = /<!--\s*bm-suggestions\b\s*([\s\S]*?)-->/gi;

const MIN_TARGET = 15;
const MAX_TARGET = 20;

export function parseSuggestions(text) {
  if (!text || typeof text !== 'string') {
    return { cleanText: text || '', suggestions: [] };
  }
  // Find ALL blocks (rare, but defensive); use the last one's contents
  const matches = [...text.matchAll(SUGGESTIONS_RE_GLOBAL)];
  if (!matches.length) return { cleanText: text, suggestions: [] };
  const last = matches[matches.length - 1];
  const block = last[1] || '';
  const suggestions = block
    .split('\n')
    .map((line) => line.replace(/^\s*[-*\u2022]\s*/, '').trim())
    .filter((line) => line && line.length <= 200)
    .slice(0, MAX_TARGET);
  // Strip ALL bm-suggestions blocks from the rendered text
  const cleanText = text.replace(SUGGESTIONS_RE_GLOBAL, '').trimEnd();
  return { cleanText, suggestions };
}

/* Static fallback bank — used both as topping-up when LLM produced fewer
   than MIN_TARGET, and as the only source when no block was present. */
export const FALLBACK_SUGGESTIONS = {
  chat: [
    'Keep going on this', 'Summarize the key points', 'Push back on this',
    'Give me a counter-example', 'Make it more concrete',
    'Simplify for a beginner', 'Try a contrarian view',
    'What would change your mind?', 'Steel-man the opposite position',
    'List 3 risks and 3 rewards', 'Translate this to plain language',
    'What\u2019s the unstated assumption here?',
    'Make a checklist out of this', 'Give me a 60-second version',
    'Show me an example', 'Suggest related questions to explore',
    'Format this as a table', 'Be more skeptical',
    'Add specifics where it\u2019s too abstract', 'Rewrite for a 12-year-old',
  ],
  journal: [
    'Reflect on this further', 'Ask me one open question',
    'Suggest a related entry to write', 'Unpack the hardest line',
    'Recommend a tiny action for tomorrow',
    'Generate an illustration for today\u2019s mood',
    'Name the emotion under the emotion',
    'Where is my body holding this?',
    'A song or photo to anchor today', 'A boundary I could practice',
    'Three things I\u2019m grateful for that aren\u2019t the usual three',
    'A conversation I should have soon',
    'A part of me I haven\u2019t heard from in a while',
    'Reframe one harsh sentence I wrote', 'A line my future self would say to me',
    'What pattern am I noticing again?',
    'Write a kinder version of this entry', 'Sit with it 60 seconds, then continue',
    'A small joy I want to remember', 'A truth I\u2019m avoiding',
  ],
  story: [
    'Continue the scene', 'Try this in second person', 'Make the opening colder',
    'Add a sensory detail', 'Cut the scene by 30%',
    'Show, don\u2019t tell, on the emotion', 'Pivot the genre',
    'Foreshadow something subtle here', 'Sharpen the protagonist\u2019s want',
    'Tighten the dialogue', 'Add a character who disagrees',
    'Recast in past tense', 'Move the turn earlier',
    'Replace the abstract noun with a specific one',
    'Give the antagonist one good point', 'Open with action, not setup',
    'Cut the adverbs', 'Add a moment of silence',
    'Try a one-paragraph version', 'End on an image, not a thought',
  ],
  ad: [
    'Try three punchier headlines', 'Make it softer / more story-driven',
    'Give me a 15-second version', 'Rewrite for an older audience',
    'Add a CTA variation', 'Match visuals to a different palette',
    'Reverse the hook', 'Cut the buzzwords',
    'Lead with the audience\u2019s pain', 'Lead with the outcome',
    'Make it a question, not a claim', 'Try a deadpan version',
    'Rewrite as a 6-second pre-roll', 'Sharpen the CTA verb',
    'Match the tone of a brand I admire', 'Open with a specific number',
    'Try a 3-frame social carousel', 'Make it work without color',
    'Strip it to one sentence', 'Add a small disqualifier (who it\u2019s NOT for)',
  ],
  music_video: [
    'Tighten the shot list to 12 rows', 'Move the climax earlier',
    'Try a single-take version', 'Swap the protagonist for an object',
    'Match the palette to a different season',
    'Give me 5 alternate AI video prompts', 'Set it entirely at night',
    'Cut the second location', 'Try this in 4:3',
    'Replace one shot with a tableau', 'Add a recurring symbol',
    'Slow the BPM cuts in act two', 'Use a single light source',
    'Strip the color in the chorus', 'Add an unexpected wardrobe change',
    'Open on the last shot first', 'Try this without the artist on camera',
    'Make every transition a match cut', 'Anchor the video around a single object',
    'Tell me 3 references in different mediums',
  ],
  analyze: [
    'What might the other person have meant?', 'Draft three response options',
    'What\u2019s the underlying need?', 'Spot cognitive biases at play',
    'Where\u2019s the boundary I should set?', 'How would a therapist frame this?',
    'Name the unspoken contract here', 'What pattern from earlier am I repeating?',
    'What would be too much to say back?', 'What does each person want NOT to lose?',
    'Identify the moment escalation happened',
    'What did I do well in my reply?',
    'Where did I project?', 'Try a response from non-violent communication',
    'Suggest a repair line if I want to mend this',
    'Help me draft a short, kind exit', 'Sit with the silence \u2014 what does it mean?',
    'What story am I telling that may not be true?',
    'What would my calmest self ask next?',
  ],
  vision: [
    'List everything in the image', 'Identify any text or signage',
    'Estimate when and where this was taken',
    'Critique the composition', 'Suggest a caption',
    'Translate any non-English text', 'Generate 5 alt-text variations',
    'Tell me the architectural style', 'Suggest an illustration pairing',
    'What\u2019s missing from this image?',
    'What\u2019s the focal point and why does it work?',
    'How would I retake this photo?',
    'Identify any people\u2019s likely emotional state', 'Identify the lighting setup',
    'Recommend a color grade',
  ],
  pdf: [
    'Summarize in 5 bullets',
    'Pull out action items with deadlines', 'List unstated assumptions',
    'Glossary of key terms', 'Skeptic\u2019s questions after reading',
    'Compare to a typical doc in this category',
    'Make a one-page exec summary',
    'Extract all names, orgs, dates as a table',
    'Find the strongest sentence and explain why',
    'Make a 10-question study guide',
    'Turn the argument into a thread',
    'Identify weak claims or fallacies',
    'Tell me what\u2019s MISSING', 'Translate the conclusion for a beginner',
    'Quote the 3 most important sentences',
  ],
  image: [
    'Try the same prompt in a different style',
    'Make it darker', 'Make it brighter', 'Change the palette to pastels',
    'Make it photorealistic', 'Render it as line art',
    'Change the time of day', 'Add a person', 'Remove all people',
    'Make it widescreen 16:9', 'Make it square 1:1',
    'Add weather (rain / snow / fog)',
    'Try a different camera lens / focal length',
    'Make it look hand-drawn', 'Give it a vintage / film grain feel',
  ],
};

/* Returns 15+ suggestions: LLM\u2019s output first, then padded with
   FALLBACK_SUGGESTIONS for the mode if the LLM came up short. */
export function suggestionsForMode(text, mode) {
  const { cleanText, suggestions } = parseSuggestions(text);
  const fallbackBank = FALLBACK_SUGGESTIONS[mode] || [];
  if (suggestions.length >= MIN_TARGET) {
    return { cleanText, suggestions: suggestions.slice(0, MAX_TARGET) };
  }
  // Top up with fallback entries we haven't already used (de-duped by lowercase)
  const seen = new Set(suggestions.map((s) => s.toLowerCase()));
  const padded = [...suggestions];
  for (const f of fallbackBank) {
    if (padded.length >= MIN_TARGET) break;
    const k = f.toLowerCase();
    if (!seen.has(k)) {
      padded.push(f);
      seen.add(k);
    }
  }
  return { cleanText, suggestions: padded.slice(0, MAX_TARGET) };
}
