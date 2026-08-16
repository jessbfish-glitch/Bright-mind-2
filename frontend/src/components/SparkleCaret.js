/**
 * SparkleCaret — global "magic spell" typing effect.
 *
 * Mounts once at the app root. Listens to `input` events on every text
 * input / textarea / contenteditable in the document and:
 *   1. Adds a `.bm-typing` class to the element (auto-removed after ~500ms
 *      of idle) so CSS can pulse its border glow on each keystroke.
 *   2. Spawns 1–2 sparkle particles at the input's edge that drift outward
 *      like flecks of pixie dust. Sparkles are DOM nodes with a short
 *      CSS animation, then auto-removed.
 *   3. Also adds a container class `.bm-magic-scope` to <body> once so the
 *      CSS in App.css can style the inputs app-wide.
 *
 * Notes:
 *   - Zero deps, pure DOM. GPU-friendly (only opacity + transform).
 *   - Skips checkboxes, radios, files, ranges, colors, hidden inputs.
 *   - Respects `prefers-reduced-motion` (particle spawn is skipped).
 *   - Caps concurrent sparkles to prevent runaway DOM growth.
 */
import { useEffect } from 'react';

const MAX_LIVE_SPARKLES = 60;
const SPARKLE_LIFETIME_MS = 950;
const TYPING_CLASS_DECAY_MS = 500;

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox', 'radio', 'file', 'range', 'color',
  'submit', 'reset', 'button', 'image', 'hidden',
]);

function isTextInput(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea') return true;
  if (tag === 'input') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  if (el.getAttribute && el.getAttribute('role') === 'textbox') return true;
  if (el.isContentEditable) return true;
  return false;
}

function getAccentColor(el) {
  // Walk up the tree looking for a themed studio wrapper that defines
  // --studio-accent. Fall back to the app's gold shimmer color.
  let node = el;
  while (node && node.nodeType === 1) {
    const cs = window.getComputedStyle(node);
    const v = cs.getPropertyValue('--studio-accent') || cs.getPropertyValue('--magic-accent');
    if (v && v.trim()) return v.trim();
    node = node.parentElement;
  }
  return 'hsl(45, 92%, 68%)';
}

function spawnSparkles(el, count = 2) {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const accent = getAccentColor(el);
  const live = document.querySelectorAll('.bm-spell-sparkle').length;
  if (live > MAX_LIVE_SPARKLES) return;

  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'bm-spell-sparkle';

    // Emit from a random spot along the input's top+right edge, biased
    // toward the trailing edge (where the caret usually is).
    const edgePick = Math.random();
    let x, y;
    if (edgePick < 0.5) {
      // top edge
      x = rect.left + rect.width * (0.35 + Math.random() * 0.6);
      y = rect.top + rect.height * (0.15 + Math.random() * 0.15);
    } else if (edgePick < 0.85) {
      // right edge
      x = rect.right - rect.width * (0.05 + Math.random() * 0.12);
      y = rect.top + rect.height * (0.2 + Math.random() * 0.5);
    } else {
      // caret-ish center
      x = rect.left + rect.width * (0.4 + Math.random() * 0.55);
      y = rect.top + rect.height * (0.4 + Math.random() * 0.3);
    }

    const dx = (Math.random() - 0.5) * 40 - 4;         // drift horizontally
    const dy = -12 - Math.random() * 26;               // rise upward
    const size = 6 + Math.random() * 6;

    s.style.setProperty('--sp-color', accent);
    s.style.setProperty('--sp-x', `${x}px`);
    s.style.setProperty('--sp-y', `${y}px`);
    s.style.setProperty('--sp-dx', `${dx}px`);
    s.style.setProperty('--sp-dy', `${dy}px`);
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;

    document.body.appendChild(s);
    setTimeout(() => {
      s.remove();
    }, SPARKLE_LIFETIME_MS);
  }
}

const typingTimers = new WeakMap();

function pulseTypingClass(el) {
  el.classList.add('bm-typing');
  // Re-trigger the animation on each keystroke by removing + re-adding
  // the class on the next frame.
  const prev = typingTimers.get(el);
  if (prev) clearTimeout(prev);
  const t = setTimeout(() => {
    el.classList.remove('bm-typing');
    typingTimers.delete(el);
  }, TYPING_CLASS_DECAY_MS);
  typingTimers.set(el, t);
}

export default function SparkleCaret() {
  useEffect(() => {
    // Ensure body has the scope class so App.css rules apply.
    document.body.classList.add('bm-magic-scope');

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const onInput = (e) => {
      const el = e.target;
      if (!isTextInput(el)) return;
      pulseTypingClass(el);
      if (reduced) return;
      // Skip if the user is deleting (Backspace produces inputType=deleteContentBackward)
      const it = e.inputType || '';
      if (it.startsWith('delete')) {
        // Half-strength on delete for a satisfying "unraveling" feel
        if (Math.random() < 0.35) spawnSparkles(el, 1);
        return;
      }
      // Bigger burst when the user starts a new word (space) or shift.
      const isBoundary = it === 'insertLineBreak' || (e.data && /\s/.test(e.data));
      spawnSparkles(el, isBoundary ? 3 : 1 + (Math.random() < 0.4 ? 1 : 0));
    };

    document.addEventListener('input', onInput, true);
    return () => {
      document.removeEventListener('input', onInput, true);
    };
  }, []);

  return null;
}
