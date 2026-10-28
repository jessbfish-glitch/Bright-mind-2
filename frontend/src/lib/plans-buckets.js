/**
 * plans-buckets — single source of truth for how "My Plans" classifies and
 * labels a saved action plan. Everything the page renders (tab counts, tab
 * contents, the pinned "Do this next" card) MUST go through these three
 * functions so a plan's bucket and its displayed date can never disagree.
 *
 * Previously the page had two separate reads of `due_date`: the tab filters
 * required an exact string match against today's date (so anything without
 * a due_date silently vanished from every tab except "All"), while the
 * pinned card printed the raw due_date string directly. Centralizing both
 * reads here fixes that class of bug for good.
 */

// Accepts a Date, an epoch number, a Firestore-Timestamp-like object
// ({ seconds } or { toDate() }), or a string in 'YYYY-MM-DD', 'M/D/YYYY',
// or any other Date-parseable format. Returns a local-midnight Date, or
// null when there genuinely is no usable date (empty, 'no date set',
// malformed, or an impossible calendar date like 2/31).
export function parseDue(raw) {
  if (raw == null || raw === '') return null;

  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;

  if (typeof raw === 'number') {
    const d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  }

  if (typeof raw === 'object') {
    if (typeof raw.toDate === 'function') {
      const d = raw.toDate();
      return d instanceof Date && !isNaN(d.getTime()) ? d : null;
    }
    if (typeof raw.seconds === 'number') {
      const d = new Date(raw.seconds * 1000);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s.toLowerCase() === 'no date set') return null;

  // 'YYYY-MM-DD' — what the <Input type="date"> in this app actually saves.
  // Built as LOCAL midnight on purpose: `new Date('2026-09-27')` parses as
  // UTC midnight and renders as the PREVIOUS day in any negative-UTC-offset
  // timezone, which is exactly the kind of off-by-one this module exists
  // to prevent.
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  // 'M/D/YYYY' or 'MM/DD/YYYY'
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const mo = Number(m[1]), d = Number(m[2]), y = Number(m[3]);
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  // Fallback — native parser (handles full ISO datetimes etc).
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? null : dt;
}

function startOfToday() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

// Exactly one of: 'done' | 'missed' | 'today' | 'upcoming' | 'unscheduled'.
export function bucketFor(plan) {
  if (plan?.status === 'done') return 'done';
  if (plan?.status === 'missed') return 'missed'; // explicitly marked missed by the user
  const due = parseDue(plan?.due_date);
  if (due == null) return 'unscheduled';
  const today = startOfToday();
  if (due.getTime() < today.getTime()) return 'missed'; // overdue, never acted on
  if (due.getTime() === today.getTime()) return 'today';
  return 'upcoming';
}

// Derived from the exact same parse as bucketFor(), so a card's badge and
// its printed date can never contradict each other.
export function dueLabel(plan) {
  const due = parseDue(plan?.due_date);
  if (due == null) return 'no date set';
  return due.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' });
}
