/**
 * SchedulePage — the Reminders & Schedule studio. One cohesive page (no
 * separate "doors") with a quick-add bar up top and Today / Upcoming /
 * Calendar tabs below, designed for fast, low-friction input.
 */
import { useEffect, useMemo, useState } from 'react';
import { addDays, format, isBefore, parseISO } from 'date-fns';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { logSwallowed } from '@/lib/devlog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Plus, Sparkles, Loader2, BellRing, BellOff, CalendarClock, AlertTriangle, PartyPopper,
} from 'lucide-react';
import { ScheduleAPI } from '@/lib/api';
import { enablePush, disablePush, pushSupported, getExistingSubscription } from '@/lib/push';
import {
  parseQuickAdd, occurrenceForDate, friendlyDate, friendlyWhen, todayStr,
} from '@/lib/schedule-utils';
import { ScheduleItemRow } from '@/components/schedule/ScheduleItemRow';
import { ScheduleItemDialog } from '@/components/schedule/ScheduleItemDialog';
import { ScheduleCalendarGrid } from '@/components/schedule/ScheduleCalendarGrid';

const UPCOMING_WINDOW_DAYS = 60;

export default function SchedulePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickText, setQuickText] = useState('');
  const [adding, setAdding] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [presetDate, setPresetDate] = useState(null);

  const [monthCursor, setMonthCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const [pushState, setPushState] = useState({ checked: false, enabled: false, supported: true });

  const loadItems = async () => {
    try {
      const { data } = await ScheduleAPI.list();
      setItems(data.items || []);
    } catch (e) {
      console.error('Failed to load schedule items:', e);
      toast.error('Could not load your reminders — try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) ScheduleAPI.setTimezone(tz).catch(() => {});
    } catch (e) { logSwallowed('SchedulePage: Intl timezone unsupported (server falls back to UTC)', e); }

    (async () => {
      if (!pushSupported()) {
        setPushState({ checked: true, enabled: false, supported: false });
        return;
      }
      const sub = await getExistingSubscription();
      setPushState({ checked: true, enabled: !!sub, supported: true });
    })();
  }, []);

  const handleQuickAdd = async () => {
    const text = quickText.trim();
    if (!text) return;
    const parsed = parseQuickAdd(text);
    setAdding(true);
    try {
      const { data } = await ScheduleAPI.create({
        title: parsed.title,
        notes: null,
        date: parsed.date,
        time: parsed.time,
        all_day: !parsed.time,
        remind: !!parsed.time,
        remind_offset_minutes: 0,
        repeat: 'none',
      });
      setItems((prev) => [...prev, data]);
      toast.success(`Added: ${data.title}`, { description: friendlyWhen(data) });
      setQuickText('');
    } catch (e) {
      console.error('Quick add failed:', e);
      toast.error('Could not add that — try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleSaveItem = async (payload, existing) => {
    try {
      if (existing) {
        const { data } = await ScheduleAPI.update(existing.id, payload);
        setItems((prev) => prev.map((it) => (it.id === existing.id ? data : it)));
        toast.success('Updated');
      } else {
        const { data } = await ScheduleAPI.create(payload);
        setItems((prev) => [...prev, data]);
        toast.success(`Added: ${data.title}`, { description: friendlyWhen(data) });
      }
    } catch (e) {
      console.error('Save failed:', e);
      toast.error('Could not save — try again.');
      throw e;
    }
  };

  const handleDeleteItem = async (item) => {
    try {
      await ScheduleAPI.remove(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      toast.success('Deleted');
    } catch (e) {
      console.error('Delete failed:', e);
      toast.error('Could not delete — try again.');
    }
  };

  const handleToggleComplete = async (item) => {
    const next = !item.completed;
    setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, completed: next } : it)));
    try {
      await ScheduleAPI.update(item.id, { completed: next });
      if (next) toast.success('Nice! Marked done.');
    } catch (e) {
      console.error('Toggle complete failed:', e);
      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, completed: !next } : it)));
      toast.error('Could not update — try again.');
    }
  };

  const handleSkipOccurrence = async (item, occurrenceDate) => {
    const already = (item.skipped_dates || []).includes(occurrenceDate);
    const nextSkipped = already
      ? (item.skipped_dates || []).filter((d) => d !== occurrenceDate)
      : [...(item.skipped_dates || []), occurrenceDate];
    setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, skipped_dates: nextSkipped } : it)));
    try {
      await ScheduleAPI.skipOccurrence(item.id, occurrenceDate);
      if (!already) toast.success('Nice! Marked done for today.');
    } catch (e) {
      console.error('Skip occurrence failed:', e);
      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, skipped_dates: item.skipped_dates || [] } : it)));
      toast.error('Could not update — try again.');
    }
  };

  const openCreateDialog = (date) => {
    setEditingItem(null);
    setPresetDate(date || todayStr());
    setDialogOpen(true);
  };
  const openEditDialog = (item) => {
    setEditingItem(item);
    setPresetDate(null);
    setDialogOpen(true);
  };

  const handleEnablePush = async () => {
    const res = await enablePush();
    if (res.ok) {
      setPushState({ checked: true, enabled: true, supported: true });
      toast.success("Real alarms are on — you'll get notified even if this tab isn't open.");
    } else if (res.reason === 'denied') {
      toast.error('Notifications are blocked for this site in your browser settings.');
    } else if (res.reason === 'unsupported') {
      toast.error("Your browser doesn't support push notifications.");
    } else {
      toast.error('Could not enable notifications — try again.');
    }
  };

  const handleDisablePush = async () => {
    await disablePush();
    setPushState((s) => ({ ...s, enabled: false }));
    toast('Real alarms turned off for this device.');
  };

  const handleTestPush = async () => {
    try {
      await ScheduleAPI.pushTest();
      toast.success('Test alarm sent — check for a notification!');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not send a test alarm.');
    }
  };

  // ── Derived views ─────────────────────────────────────────────────────
  const today = todayStr();

  const todayItems = useMemo(() => {
    const now = new Date();
    return items
      .map((it) => ({ it, occ: occurrenceForDate(it, now) }))
      .filter((x) => x.occ)
      .sort((a, b) => (a.it.time || '').localeCompare(b.it.time || ''));
  }, [items]);

  const overdueItems = useMemo(
    () => items.filter((it) => (it.repeat || 'none') === 'none' && !it.completed && isBefore(parseISO(it.date), parseISO(today))),
    [items, today]
  );

  const upcomingGroups = useMemo(() => {
    const groups = [];
    for (let i = 1; i <= UPCOMING_WINDOW_DAYS; i += 1) {
      const day = addDays(new Date(), i);
      const dayItems = items
        .map((it) => ({ it, occ: occurrenceForDate(it, day) }))
        .filter((x) => x.occ && !(x.it.repeat !== 'none' ? (x.it.skipped_dates || []).includes(x.occ) : x.it.completed));
      if (dayItems.length) groups.push({ date: day, items: dayItems });
    }
    return groups;
  }, [items]);

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const selectedDayItems = useMemo(
    () => items.map((it) => ({ it, occ: occurrenceForDate(it, selectedDate) })).filter((x) => x.occ),
    [items, selectedDate]
  );

  return (
    <ThemedStudioShell slug="schedule" backTo="/" backLabel="Studios" testId="schedule-page">
      {/* Quick add */}
      <Card className="mt-4 magical-card" data-testid="schedule-quickadd-card">
        <CardContent className="pt-5">
          <div className="flex gap-2">
            <Input
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !adding) handleQuickAdd(); }}
              placeholder='Add a reminder or event… e.g. "Dentist tomorrow 3pm"'
              aria-label="Add a reminder or event"
              className="text-base h-11"
              data-testid="schedule-quickadd-input"
            />
            <Button
              onClick={handleQuickAdd}
              disabled={adding || !quickText.trim()}
              className="h-11 px-4 shrink-0"
              data-testid="schedule-quickadd-submit"
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              className="h-11 px-3 shrink-0"
              onClick={() => openCreateDialog(todayStr())}
              data-testid="schedule-quickadd-details-button"
              aria-label="Add with full details"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Type naturally — date & time are picked up automatically. No date? It'll default to today, no alarm.
          </p>
        </CardContent>
      </Card>

      {/* Push notification banner */}
      {pushState.checked && pushState.supported && !pushState.enabled && (
        <Card className="mt-3" data-testid="schedule-push-banner">
          <CardContent className="pt-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-sm">
              <BellRing className="h-4 w-4" style={{ color: 'var(--studio-accent2, var(--studio-accent))' }} />
              Turn on real alarms — get notified even when this tab isn't open.
            </div>
            <Button size="sm" onClick={handleEnablePush} data-testid="schedule-enable-push-button">
              Enable notifications
            </Button>
          </CardContent>
        </Card>
      )}
      {pushState.checked && pushState.enabled && (
        <div className="mt-3 flex items-center justify-between gap-3 flex-wrap text-xs text-muted-foreground px-1">
          <span className="flex items-center gap-1.5"><BellRing className="h-3.5 w-3.5" /> Real alarms are on for this device.</span>
          <div className="flex gap-3">
            <button className="underline hover:opacity-80" onClick={handleTestPush} data-testid="schedule-test-push-button">Send test alarm</button>
            <button className="underline hover:opacity-80 flex items-center gap-1" onClick={handleDisablePush} data-testid="schedule-disable-push-button">
              <BellOff className="h-3 w-3" /> Turn off
            </button>
          </div>
        </div>
      )}

      <Tabs defaultValue="today" className="mt-5">
        <TabsList data-testid="schedule-tabs">
          <TabsTrigger value="today" data-testid="schedule-tab-today">Today</TabsTrigger>
          <TabsTrigger value="upcoming" data-testid="schedule-tab-upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="calendar" data-testid="schedule-tab-calendar">Calendar</TabsTrigger>
        </TabsList>

        {/* Today */}
        <TabsContent value="today" className="mt-4 space-y-3" data-testid="schedule-panel-today">
          {overdueItems.length > 0 && (
            <div className="space-y-2 mb-2">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <AlertTriangle className="h-3 w-3" /> Overdue
              </div>
              {overdueItems.map((item) => (
                <ScheduleItemRow
                  key={item.id}
                  item={item}
                  occurrenceDate={item.date}
                  onToggleComplete={handleToggleComplete}
                  onSkipOccurrence={handleSkipOccurrence}
                  onEdit={openEditDialog}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Loading…</p>
          ) : todayItems.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground" data-testid="schedule-today-empty">
              <PartyPopper className="h-7 w-7 mx-auto mb-2" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm">Nothing on today. Add something above, or enjoy the clear day.</p>
            </div>
          ) : (
            todayItems.map(({ it, occ }) => (
              <ScheduleItemRow
                key={it.id}
                item={it}
                occurrenceDate={occ}
                onToggleComplete={handleToggleComplete}
                onSkipOccurrence={handleSkipOccurrence}
                onEdit={openEditDialog}
                onDelete={handleDeleteItem}
              />
            ))
          )}
        </TabsContent>

        {/* Upcoming */}
        <TabsContent value="upcoming" className="mt-4 space-y-5" data-testid="schedule-panel-upcoming">
          {loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Loading…</p>
          ) : upcomingGroups.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground" data-testid="schedule-upcoming-empty">
              <CalendarClock className="h-7 w-7 mx-auto mb-2" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm">Nothing coming up in the next {UPCOMING_WINDOW_DAYS} days.</p>
            </div>
          ) : (
            upcomingGroups.map(({ date, items: dayItems }) => (
              <div key={date.toISOString()}>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
                  {friendlyDate(format(date, 'yyyy-MM-dd'))}
                </div>
                <div className="space-y-2">
                  {dayItems.map(({ it, occ }) => (
                    <ScheduleItemRow
                      key={`${it.id}-${occ}`}
                      item={it}
                      occurrenceDate={occ}
                      onToggleComplete={handleToggleComplete}
                      onSkipOccurrence={handleSkipOccurrence}
                      onEdit={openEditDialog}
                      onDelete={handleDeleteItem}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* Calendar */}
        <TabsContent value="calendar" className="mt-4" data-testid="schedule-panel-calendar">
          <Card>
            <CardContent className="pt-5">
              <ScheduleCalendarGrid
                items={items}
                monthCursor={monthCursor}
                onMonthChange={setMonthCursor}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            </CardContent>
          </Card>

          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {friendlyDate(selectedDateStr)}
              </div>
              <Button size="sm" variant="outline" onClick={() => openCreateDialog(selectedDateStr)} data-testid="schedule-calendar-add-for-day">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add for this day
              </Button>
            </div>
            <div className="space-y-2">
              {selectedDayItems.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center" data-testid="schedule-calendar-day-empty">
                  Nothing scheduled this day.
                </p>
              ) : (
                selectedDayItems.map(({ it, occ }) => (
                  <ScheduleItemRow
                    key={`${it.id}-${occ}`}
                    item={it}
                    occurrenceDate={occ}
                    onToggleComplete={handleToggleComplete}
                    onSkipOccurrence={handleSkipOccurrence}
                    onEdit={openEditDialog}
                    onDelete={handleDeleteItem}
                  />
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <ScheduleItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editingItem}
        presetDate={presetDate}
        onSave={handleSaveItem}
        onDelete={editingItem ? handleDeleteItem : undefined}
      />
    </ThemedStudioShell>
  );
}
