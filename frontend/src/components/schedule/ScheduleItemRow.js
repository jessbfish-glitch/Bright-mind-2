import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Bell, Repeat, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { friendlyTime } from '@/lib/schedule-utils';

const REPEAT_LABEL = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

export function ScheduleItemRow({ item, occurrenceDate, onToggleComplete, onSkipOccurrence, onEdit, onDelete }) {
  const isRepeating = (item.repeat || 'none') !== 'none';
  const occ = occurrenceDate || item.date;
  const checked = isRepeating
    ? (item.skipped_dates || []).includes(occ)
    : !!item.completed;

  const handleCheck = () => {
    if (isRepeating) onSkipOccurrence(item, occ);
    else onToggleComplete(item);
  };

  return (
    <div
      className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-secondary/60 transition-colors"
      data-testid={`schedule-item-row-${item.id}`}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={handleCheck}
        className="mt-1 h-5 w-5 shrink-0"
        data-testid={`schedule-item-check-${item.id}`}
        aria-label={`Mark "${item.title}" done`}
      />
      <button
        type="button"
        onClick={() => onEdit(item)}
        className="flex-1 min-w-0 text-left"
        data-testid={`schedule-item-open-${item.id}`}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn('font-medium', checked && 'line-through text-muted-foreground')}>
            {item.title}
          </span>
          {item.time ? (
            <Badge variant="outline" className="text-[10px]">{friendlyTime(item.time)}</Badge>
          ) : (
            <Badge variant="outline" className="text-[10px]">All day</Badge>
          )}
          {isRepeating && (
            <Badge variant="secondary" className="text-[10px] gap-1">
              <Repeat className="h-3 w-3" /> {REPEAT_LABEL[item.repeat] || item.repeat}
            </Badge>
          )}
          {item.remind && <Bell className="h-3.5 w-3.5" style={{ color: 'var(--studio-accent2, var(--studio-accent))' }} />}
        </div>
        {item.notes && (
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.notes}</p>
        )}
      </button>
      <div className="flex items-center gap-1 shrink-0">
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8"
          onClick={() => onEdit(item)}
          data-testid={`schedule-item-edit-${item.id}`}
          aria-label="Edit"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 hover:text-destructive"
          onClick={() => onDelete(item)}
          data-testid={`schedule-item-delete-${item.id}`}
          aria-label="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export default ScheduleItemRow;
