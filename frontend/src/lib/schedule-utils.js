/**
 * schedule-utils.js — shared helpers for the Reminders & Schedule studio.
 * Keeps quick-add parsing, occurrence math, and formatting in one place
 * so the page/components/alarm-watcher all agree on the rules.
 */
import * as chrono from 'chrono-node';
import { format, parseISO, isToday as isTodayFn, isTomorrow as isTomorrowFn, addDays } from 'date-fns';

export const REMIND_OFFSET_OPTIONS = [
  { value: 0, label: 'At the time' },
  { value: 10, label: '10 min before' },
  { value: 30, label: '30 min before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
];

export const REPEAT_OPTIONS = [
  { value: 'none', label: "Doesn't repeat" },
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
];

export function todayStr() {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Parse free text like "Dentist tomorrow 3pm" into { title, date, time, hasTime }. */
export function parseQuickAdd(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return { title: '', date: todayStr(), time: null, hasTime: false };
  let results = [];
  try {
    results = chrono.parse(trimmed, new Date(), { forwardDate: true });
  } catch (e) {
    results = [];
  }
  if (!results.length) {
    return { title: trimmed, date: todayStr(), time: null, hasTime: false };
  }
  const r = results[0];
  const dt = r.start.date();
  const hasTime = r.start.isCertain('hour');
  let title = (trimmed.slice(0, r.index) + trimmed.slice(r.index + r.text.length))
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,.-]+|[\s,.-]+$/g, '')
    .trim();
  if (!title) title = trimmed;
  return {
    title,
    date: format(dt, 'yyyy-MM-dd'),
    time: hasTime ? format(dt, 'HH:mm') : null,
    hasTime,
  };
}

/** Does this item produce an occurrence on `dateObj` (a JS Date, local)? Returns the ISO date string or null. */
export function occurrenceForDate(item, dateObj) {
  if (!item?.date) return null;
  const anchor = parseISO(item.date);
  if (dateObj < new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())) return null;
  const repeat = item.repeat || 'none';
  const iso = format(dateObj, 'yyyy-MM-dd');
  if (repeat === 'none') return iso === item.date ? iso : null;
  if (repeat === 'daily') return iso;
  if (repeat === 'weekly') return dateObj.getDay() === anchor.getDay() ? iso : null;
  if (repeat === 'monthly') {
    const lastDay = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
    const targetDay = Math.min(anchor.getDate(), lastDay);
    return dateObj.getDate() === targetDay ? iso : null;
  }
  return null;
}

/** Expand an item's occurrences within [rangeStart, rangeEnd] (inclusive, JS Dates). */
export function expandOccurrences(item, rangeStart, rangeEnd) {
  const out = [];
  let cursor = new Date(rangeStart);
  let guard = 0;
  while (cursor <= rangeEnd && guard < 400) {
    const occ = occurrenceForDate(item, cursor);
    if (occ) out.push(occ);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return out;
}

/** The datetime (local) at which an item's alarm should fire for a given occurrence date string. */
export function computeTriggerTime(item, occurrenceDate) {
  const timeStr = item.time || '09:00';
  const dt = new Date(`${occurrenceDate || item.date}T${timeStr}:00`);
  if (Number.isNaN(dt.getTime())) return null;
  const offset = item.remind_offset_minutes || 0;
  return new Date(dt.getTime() - offset * 60000);
}

export function friendlyDate(dateStr) {
  const d = parseISO(dateStr);
  if (isTodayFn(d)) return 'Today';
  if (isTomorrowFn(d)) return 'Tomorrow';
  return format(d, 'EEE, MMM d');
}

export function friendlyTime(timeStr) {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return format(d, 'h:mm a');
}

export function friendlyWhen(item) {
  const d = friendlyDate(item.date);
  const t = friendlyTime(item.time);
  return t ? `${d} at ${t}` : `${d} · All day`;
}
