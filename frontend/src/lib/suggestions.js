/* Parses the hidden `<!-- bm-suggestions ... -->` block out of an assistant
   message and returns { cleanText, suggestions: string[] }. If no block is
   present, suggestions is an empty array and cleanText is the input unchanged.

   The block format (produced by SUGGESTIONS_INSTRUCTION on the backend) is:

     <!-- bm-suggestions
     - first suggestion
     - second suggestion
     ...
     -->
*/

const SUGGESTIONS_RE = /\n?<!--\s*bm-suggestions\s*([\s\S]*?)-->\s*$/i;

export function parseSuggestions(text) {
  if (!text || typeof text !== 'string') {
    return { cleanText: text || '', suggestions: [] };
  }
  const m = text.match(SUGGESTIONS_RE);
  if (!m) return { cleanText: text, suggestions: [] };
  const block = m[1] || '';
  const suggestions = block
    .split('\n')
    .map((line) => line.replace(/^\s*[-*\u2022]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 20);
  const cleanText = text.replace(SUGGESTIONS_RE, '').trimEnd();
  return { cleanText, suggestions };
}

/* Static fallback bank — used when the LLM forgets to emit the block. */
export const FALLBACK_SUGGESTIONS = {
  chat: [
    'Keep going on this',
    'Summarize the key points',
    'Push back on this',
    'Give me a counter-example',
    'Make it more concrete',
    'Simplify for a beginner',
  ],
  journal: [
    'Reflect on this further',
    'Ask me one open question',
    'Suggest a related entry to write',
    'Sit with the hardest line and unpack it',
    'Recommend a small action for tomorrow',
    'Generate an illustration for today\u2019s mood',
  ],
  story: [
    'Continue the scene',
    'Try this in second person',
    'Make the opening colder',
    'Add a sensory detail',
    'Cut the scene by 30%',
    'Show, don\u2019t tell, on the emotion',
    'Pivot the genre',
  ],
  ad: [
    'Try three punchier headlines',
    'Make it softer / more story-driven',
    'Give me a 15-second version',
    'Rewrite for an older audience',
    'Add a CTA variation',
    'Match the visual direction to a different palette',
  ],
  music_video: [
    'Tighten the shot list to 12 rows',
    'Move the climax earlier',
    'Try a single-take version',
    'Swap the protagonist for an object',
    'Match the palette to a different season',
    'Give me 5 alternate AI video prompts',
  ],
  analyze: [
    'What might the other person have meant?',
    'Draft three response options for me',
    'What\u2019s the underlying need?',
    'Spot any cognitive biases here',
    'Where\u2019s the boundary I should set?',
    'How would a therapist frame this?',
  ],
};

export function suggestionsForMode(text, mode) {
  const { cleanText, suggestions } = parseSuggestions(text);
  if (suggestions.length) return { cleanText, suggestions };
  return { cleanText, suggestions: FALLBACK_SUGGESTIONS[mode] || [] };
}
