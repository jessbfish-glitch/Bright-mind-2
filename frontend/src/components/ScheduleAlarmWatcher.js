/**
 * ScheduleAlarmWatcher — mounted once at app root. Polls the user's
 * schedule items and shows an in-app alarm (modal + sound) the moment a
 * reminder is due, regardless of which page the user is currently on.
 * This is the "tab is open" fallback; real Web Push (lib/push.js) covers
 * the "tab isn't focused/open" case.
 */
import { useEffect, useRef, useState } from 'react';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { AlarmClock, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ScheduleAPI } from '@/lib/api';
import { computeTriggerTime, friendlyWhen, occurrenceForDate } from '@/lib/schedule-utils';

const FETCH_INTERVAL_MS = 60000;
const CHECK_INTERVAL_MS = 15000;
const GRACE_MS = 5 * 60 * 1000;
const ALERTED_KEY = 'bm_schedule_alerted_ids';
const SNOOZE_KEY = 'bm_schedule_snoozed';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.warn(`Could not read ${key} from localStorage:`, e);
    return fallback;
  }
}
function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Could not persist ${key} to localStorage:`, e);
  }
}

function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const beep = (delay, freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.4);
    };
    beep(0, 880);
    beep(0.45, 1100);
    beep(0.9, 880);
  } catch (e) {
    console.warn('Could not play alarm chime:', e);
  }
}

export function ScheduleAlarmWatcher() {
  const { user } = useAuth();
  const itemsRef = useRef([]);
  const [queue, setQueue] = useState([]);

  // Refetch the item list periodically.
  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    const fetchItems = async () => {
      try {
        const { data } = await ScheduleAPI.list();
        if (!cancelled) itemsRef.current = data.items || [];
      } catch (e) {
        console.warn('Could not refresh schedule items for alarm watcher:', e);
      }
    };
    fetchItems();
    // Best-effort: keep the backend's timezone record fresh for accurate push timing.
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) ScheduleAPI.setTimezone(tz).catch(() => {});
    } catch (e) { /* Intl unsupported — server falls back to UTC */ }

    const interval = setInterval(fetchItems, FETCH_INTERVAL_MS);
    return () => { cancelled = true; clearInterval(interval); };
  }, [user]);

  // Check for due alarms.
  useEffect(() => {
    if (!user) return undefined;
    const alertedIds = new Set(readJSON(ALERTED_KEY, []));
    const snoozeMap = readJSON(SNOOZE_KEY, {});

    const check = () => {
      const now = Date.now();
      for (const item of itemsRef.current) {
        if (!item.remind || item.completed) continue;
        // Repeating items (daily/weekly/monthly) only have a real alarm
        // moment on the days their rule actually matches — using the
        // item's original anchor `item.date` here (as earlier code did)
        // meant a daily/weekly/monthly reminder's trigger time was always
        // computed against its very first day, which is almost always
        // long past the 5-minute grace window, so it could never fire
        // again after day one. occurrenceForDate finds TODAY's real
        // occurrence (or null if the rule doesn't match today).
        const occDate = occurrenceForDate(item, new Date());
        if (!occDate) continue;
        if ((item.skipped_dates || []).includes(occDate)) continue;
        const dedupKey = `${item.id}:${occDate}`;
        if (alertedIds.has(dedupKey)) continue;
        if (queue.some((q) => q.dedupKey === dedupKey)) continue;
        const trigger = computeTriggerTime(item, occDate);
        if (!trigger) continue;
        const snoozeUntil = snoozeMap[dedupKey];
        let due = false;
        if (snoozeUntil) {
          if (now >= snoozeUntil) due = true;
        } else {
          const diff = now - trigger.getTime();
          due = diff >= 0 && diff <= GRACE_MS;
        }
        if (due) {
          if (snoozeUntil) {
            delete snoozeMap[dedupKey];
            writeJSON(SNOOZE_KEY, snoozeMap);
          }
          setQueue((q) => [...q, { item, trigger, dedupKey, occDate }]);
          playChime();
          break; // show one alarm at a time
        }
      }
    };
    check();
    const interval = setInterval(check, CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, queue.length]);

  if (!queue.length) return null;
  const current = queue[0];

  const popQueue = () => setQueue((q) => q.slice(1));

  const dismiss = () => {
    const alerted = new Set(readJSON(ALERTED_KEY, []));
    alerted.add(current.dedupKey);
    writeJSON(ALERTED_KEY, Array.from(alerted));
    popQueue();
  };

  const snooze = (minutes) => {
    const snoozeMap = readJSON(SNOOZE_KEY, {});
    snoozeMap[current.dedupKey] = Date.now() + minutes * 60000;
    writeJSON(SNOOZE_KEY, snoozeMap);
    popQueue();
  };

  const markDone = async () => {
    try {
      await ScheduleAPI.update(current.item.id, { completed: true });
      itemsRef.current = itemsRef.current.map((it) =>
        it.id === current.item.id ? { ...it, completed: true } : it
      );
    } catch (e) {
      console.warn('Could not mark item done from alarm:', e);
    }
    dismiss();
  };

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open) dismiss(); }}>
      <AlertDialogContent data-testid="schedule-alarm-dialog">
        <AlertDialogHeader>
          <div className="flex items-center gap-2">
            <AlarmClock className="h-5 w-5 text-amber-500" />
            <AlertDialogTitle data-testid="schedule-alarm-title">{current.item.title}</AlertDialogTitle>
          </div>
          <AlertDialogDescription data-testid="schedule-alarm-description">
            {friendlyWhen({ ...current.item, date: current.occDate || current.item.date })}
            {current.item.notes ? ` — ${current.item.notes}` : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
          <AlertDialogCancel onClick={() => snooze(10)} data-testid="schedule-alarm-snooze-button">
            Snooze 10 min
          </AlertDialogCancel>
          <Button variant="outline" onClick={dismiss} data-testid="schedule-alarm-dismiss-button">
            Dismiss
          </Button>
          <AlertDialogAction onClick={markDone} data-testid="schedule-alarm-done-button">
            <Check className="h-4 w-4 mr-1.5" /> Mark done
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default ScheduleAlarmWatcher;
