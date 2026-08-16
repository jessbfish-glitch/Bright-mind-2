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

const BURST_LIFETIME_MS = 1100;

/**
 * Explode a ring of sparkles from an element's center — used on send buttons
 * to make each message "fly off" with matching magic sparks.
 */
function sparkleBurst(el, opts = {}) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const accent = opts.color || getAccentColor(el);
  const count = opts.count || 16;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  // Give the burst enough headroom without shooting off screen.
  const spread = Math.max(80, Math.min(rect.width + 60, 220));

  // 1) Radial ring shockwave
  const ring = document.createElement('span');
  ring.className = 'bm-spell-shockwave';
  ring.style.setProperty('--sp-color', accent);
  ring.style.left = `${cx}px`;
  ring.style.top = `${cy}px`;
  document.body.appendChild(ring);
  setTimeout(() => ring.remove(), 780);

  // 2) Fanned sparkle particles
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'bm-spell-sparkle';
    // Even angular distribution + small jitter, biased slightly upward.
    const baseAngle = (i / count) * Math.PI * 2;
    const angle = baseAngle + (Math.random() - 0.5) * 0.35;
    const dist = spread * (0.6 + Math.random() * 0.8);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 14; // gravity-defying lift
    const size = 6 + Math.random() * 7;
    s.style.setProperty('--sp-color', accent);
    s.style.setProperty('--sp-x', `${cx}px`);
    s.style.setProperty('--sp-y', `${cy}px`);
    s.style.setProperty('--sp-dx', `${dx}px`);
    s.style.setProperty('--sp-dy', `${dy}px`);
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;
    s.style.animationDuration = `${BURST_LIFETIME_MS}ms`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), BURST_LIFETIME_MS + 50);
  }
}

// Expose so anywhere in the app can `window.bmSparkleBurst(btn)` if needed.
if (typeof window !== 'undefined') {
  window.bmSparkleBurst = sparkleBurst;
}

// Selectors that describe "send-like" buttons that should burst on click.
const BURST_SELECTORS = [
  '[data-sparkle-burst]',
  '[data-testid="composer-send-button"]',
  '[data-testid$="-send-button"]',
  '[data-testid$="-submit"]',
  '[data-testid="chart-interpret-button"]',
  '[data-testid="chart-submit"]',
  '[data-testid="quiz-submit-button"]',
  '[data-testid="quiz-interpret-button"]',
  '[data-testid$="-interpret-button"]',
  '.magical-btn',
];
const BURST_SELECTOR = BURST_SELECTORS.join(',');

function findBurstTarget(target) {
  if (!target || target.nodeType !== 1) return null;
  const el = target.closest && target.closest(BURST_SELECTOR);
  if (!el) return null;
  // Skip disabled buttons.
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
  return el;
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

    const onClick = (e) => {
      const btn = findBurstTarget(e.target);
      if (!btn) return;
      sparkleBurst(btn);
    };
    // Also listen for Enter-key sends inside composer textareas.
    const onKey = (e) => {
      if (e.key !== 'Enter') return;
      const el = e.target;
      if (!isTextInput(el)) return;
      // Composer sends on plain Enter for small modes, Cmd/Ctrl+Enter for big.
      if (e.shiftKey) return;
      // Find nearest send button in the same form-ish container.
      const root = el.closest('form,[data-testid$="-composer"],[data-testid="composer"],div.sticky') || document;
      const btn = root.querySelector('[data-testid="composer-send-button"], [data-sparkle-burst]');
      if (btn && !btn.disabled) sparkleBurst(btn);
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);

    return () => {
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, []);

  return null;
}
