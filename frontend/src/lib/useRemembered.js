/**
 * useRemembered — single source of truth for "everything the app remembers
 * about you", pulled from the EXISTING endpoints only (no backend changes):
 *   /memory, /patterns, /checkins, /goals, /contacts, /gtky/profiles
 *
 * Uses Promise.allSettled so one slow/failing endpoint never blocks the
 * others — each section degrades independently (empty array + its own
 * `errors` flag) instead of the whole rail breaking.
 *
 * A tiny module-level cache means switching studios doesn't re-fetch on
 * every mount — `refresh()` is available for callers that just mutated
 * something (e.g. added a memory fact) and want the rail to catch up.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MemoryAPI, PatternsAPI, CheckinsAPI, GoalsAPI, ContactsAPI, GTKYAPI,
} from '@/lib/api';

let cache = null; // { data, errors, fetchedAt }
let inFlight = null;
const listeners = new Set();
const STALE_MS = 60 * 1000; // refetch at most once a minute unless forced
const DAY = 86400000;

// How old is too old, per source — a rule with a number, not a feeling.
// Past this many days, an item is flagged "possibly out of date" instead of
// being silently treated as still true.
const WINDOWS = { fact: 180, pattern: 45, checkin: 7, profile: 120, person: 365 };

export function freshness(iso, staleAfterDays, now = Date.now()) {
  if (!iso) return { state: 'unknown', days: null };
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return { state: 'unknown', days: null };
  const days = Math.floor((now - t) / DAY);
  if (days >= staleAfterDays) return { state: 'stale', days };
  if (days >= Math.floor(staleAfterDays / 2)) return { state: 'aging', days };
  return { state: 'fresh', days };
}

export function agoLabel(f) {
  if (!f || f.state === 'unknown' || f.days === null) return 'age unknown';
  if (f.days <= 0) return 'today';
  if (f.days === 1) return 'yesterday';
  if (f.days < 30) return `${f.days} days ago`;
  const months = Math.round(f.days / 30);
  if (months < 18) return `${months} months ago`;
  return `${Math.round(f.days / 365)} years ago`;
}

// Joins Contacts (People) + GTKY profiles into one de-duplicated "People"
// list — matched by contact_id first, then by normalized name — so the same
// person doesn't show up twice just because they exist in both sources.
export function joinPeople(contacts, profiles, now = Date.now()) {
  const used = new Set();
  const norm = (s) => String(s || '').trim().toLowerCase();
  const make = (c, p) => ({
    id: (c && c.id) || `profile:${p && p.id}`,
    contactId: (c && c.id) || null,
    profileId: (p && p.id) || null,
    name: (c && c.name) || (p && p.subject_name) || 'Unnamed',
    relationship: (c && c.relationship_type) || (p && p.relationship) || null,
    hasProfile: !!p,
    generatedAt: (p && p.generated_at) || null,
    gist: p && p.overall_perspective ? String(p.overall_perspective).slice(0, 160) : null,
    fresh: p
      ? freshness(p.generated_at || p.updated_at, WINDOWS.profile, now)
      : freshness(c && c.updated_at, WINDOWS.person, now),
  });
  const out = [];
  (contacts || []).forEach((c) => {
    let match = (profiles || []).find((p) => !used.has(p.id) && p.contact_id && p.contact_id === c.id);
    if (!match) match = (profiles || []).find((p) => !used.has(p.id) && norm(p.subject_name) === norm(c.name));
    if (match) used.add(match.id);
    out.push(make(c, match));
  });
  (profiles || []).forEach((p) => { if (!used.has(p.id)) out.push(make(null, p)); });
  return out.sort((a, b) => (a.hasProfile !== b.hasProfile ? (a.hasProfile ? -1 : 1) : a.name.localeCompare(b.name)));
}

async function fetchAll() {
  const [facts, patterns, checkins, goals, contacts, gtky] = await Promise.allSettled([
    MemoryAPI.list(),
    PatternsAPI.list(),
    CheckinsAPI.list(),
    GoalsAPI.list(),
    ContactsAPI.list(),
    GTKYAPI.list(),
  ]);

  const pick = (r, key) => (r.status === 'fulfilled' ? (r.value?.data?.[key] ?? r.value?.data ?? []) : []);

  const data = {
    facts: pick(facts, 'facts') || [],
    patterns: pick(patterns, 'patterns') || [],
    checkins: pick(checkins, 'checkins') || [],
    goals: pick(goals, 'goals') || [],
    contacts: contacts.status === 'fulfilled' ? (contacts.value?.data || []) : [],
    gtky: gtky.status === 'fulfilled' ? (gtky.value?.data || []) : [],
  };
  const errors = {
    facts: facts.status === 'rejected',
    patterns: patterns.status === 'rejected',
    checkins: checkins.status === 'rejected',
    goals: goals.status === 'rejected',
    contacts: contacts.status === 'rejected',
    gtky: gtky.status === 'rejected',
  };
  return { data, errors, fetchedAt: Date.now() };
}

function notify() {
  listeners.forEach((l) => l(cache));
}

function load(force) {
  if (inFlight) return inFlight;
  if (!force && cache && Date.now() - cache.fetchedAt < STALE_MS) {
    return Promise.resolve(cache);
  }
  inFlight = fetchAll().then((result) => {
    cache = result;
    inFlight = null;
    notify();
    return result;
  }).catch(() => {
    inFlight = null;
    return cache;
  });
  return inFlight;
}

/** Build a few short, human seeds out of the raw lists — used by the rail
 *  summary and by personalized prompt chips elsewhere in the app. */
export function buildSeeds(data) {
  if (!data) return null;
  const activeGoal = (data.goals || []).find((g) => g.status === 'active');
  const improvingPattern = (data.patterns || []).find((p) => p.status === 'improving');
  const activePattern = improvingPattern || (data.patterns || []).find((p) => p.status === 'active');
  const openCheckin = (data.checkins || []).find((c) => c.status === 'open');
  const topFact = (data.facts || [])[0];
  const people = joinPeople(data.contacts, data.gtky);
  const person = people[0]?.name;
  return { activeGoal, activePattern, openCheckin, topFact, person };
}

/** Drift: what fraction of dated items are past their freshness window —
 *  surfaced as a single banner so stale beliefs don't quietly steer new
 *  answers without the user noticing. */
export function computeDrift(data, now = Date.now()) {
  const rows = [
    ...(data.facts || []).map((f) => freshness(f.updated_at || f.created_at, WINDOWS.fact, now)),
    ...(data.patterns || []).filter((p) => p.status !== 'archived').map((p) => freshness(p.updated_at || p.created_at, WINDOWS.pattern, now)),
    ...(data.checkins || []).filter((c) => c.status === 'open').map((c) => freshness(c.created_at || c.updated_at, WINDOWS.checkin, now)),
    ...joinPeople(data.contacts, data.gtky, now).map((p) => p.fresh),
  ];
  let dated = 0; let stale = 0;
  rows.forEach((f) => { if (f.state !== 'unknown') { dated += 1; if (f.state === 'stale') stale += 1; } });
  return { dated, stale, ratio: dated === 0 ? null : stale / dated };
}

export function useRemembered() {
  const [state, setState] = useState(cache);
  const [loading, setLoading] = useState(!cache);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const listener = (next) => { if (mounted.current) setState(next); };
    listeners.add(listener);
    load(false).then(() => { if (mounted.current) setLoading(false); });
    return () => { mounted.current = false; listeners.delete(listener); };
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    return load(true).then((next) => { if (mounted.current) setLoading(false); return next; });
  }, []);

  const data = state?.data || { facts: [], patterns: [], checkins: [], goals: [], contacts: [], gtky: [] };
  const errors = state?.errors || {};
  const people = joinPeople(data.contacts, data.gtky);
  const drift = computeDrift(data);

  return {
    ...data, people, errors, loading, refresh, drift,
    seeds: buildSeeds(data),
    freshnessFor: (kind, item) => freshness(
      kind === 'checkin' ? (item.created_at || item.updated_at) : (item.updated_at || item.created_at),
      WINDOWS[kind] || 90,
    ),
  };
}
