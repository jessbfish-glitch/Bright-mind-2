import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  addMonths, subMonths, format, isSameMonth, isSameDay, isToday as isTodayFn,
} from 'date-fns';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { occurrenceForDate } from '@/lib/schedule-utils';

const WEEKDAYS = [
  { key: 'sun', label: 'S' }, { key: 'mon', label: 'M' }, { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' }, { key: 'thu', label: 'T' }, { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
];

function dayOccurrenceCount(items, day) {
  let count = 0;
  for (const it of items) {
    const occ = occurrenceForDate(it, day);
    if (!occ) continue;
    const isRepeating = (it.repeat || 'none') !== 'none';
    const done = isRepeating ? (it.skipped_dates || []).includes(occ) : it.completed;
    if (!done) count += 1;
  }
  return count;
}

export function ScheduleCalendarGrid({ items, monthCursor, onMonthChange, selectedDate, onSelectDate }) {
  const monthStart = startOfMonth(monthCursor);
  const monthEnd = endOfMonth(monthCursor);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  return (
    <div data-testid="schedule-calendar-grid">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display text-lg font-semibold" style={{ color: 'var(--studio-accent)' }}>
          {format(monthCursor, 'MMMM yyyy')}
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onMonthChange(subMonths(monthCursor, 1))} data-testid="schedule-calendar-prev-month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => onMonthChange(new Date())} data-testid="schedule-calendar-today-button">
            Today
          </Button>
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onMonthChange(addMonths(monthCursor, 1))} data-testid="schedule-calendar-next-month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((d) => (
          <div key={d.key} className="text-center text-[11px] uppercase tracking-wider text-muted-foreground py-1">{d.label}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const inMonth = isSameMonth(day, monthCursor);
          const selected = isSameDay(day, selectedDate);
          const today = isTodayFn(day);
          const count = dayOccurrenceCount(items, day);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelectDate(day)}
              data-testid={`schedule-calendar-day-${format(day, 'yyyy-MM-dd')}`}
              className="aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 text-sm transition-colors border"
              style={{
                opacity: inMonth ? 1 : 0.35,
                borderColor: selected ? 'var(--studio-accent)' : 'transparent',
                background: selected
                  ? 'color-mix(in srgb, var(--studio-accent) 14%, transparent)'
                  : today
                    ? 'color-mix(in srgb, var(--studio-accent2, var(--studio-accent)) 12%, transparent)'
                    : 'transparent',
                fontWeight: today ? 700 : 400,
              }}
            >
              <span>{format(day, 'd')}</span>
              {count > 0 && (
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: 'var(--studio-accent2, var(--studio-accent))' }}
                  aria-hidden
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ScheduleCalendarGrid;
