import { useEffect, useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import { Loader2, Trash2 } from 'lucide-react';
import { REMIND_OFFSET_OPTIONS, REPEAT_OPTIONS, todayStr } from '@/lib/schedule-utils';

const EMPTY = {
  title: '', notes: '', date: todayStr(), time: '', allDay: true,
  remind: false, remindOffset: 0, repeat: 'none',
};

export function ScheduleItemDialog({ open, onOpenChange, item, presetDate, onSave, onDelete }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setForm({
        title: item.title || '',
        notes: item.notes || '',
        date: item.date || todayStr(),
        time: item.time || '',
        allDay: !item.time,
        remind: !!item.remind,
        remindOffset: item.remind_offset_minutes ?? 0,
        repeat: item.repeat || 'none',
      });
    } else {
      setForm({ ...EMPTY, date: presetDate || todayStr() });
    }
  }, [open, item, presetDate]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        notes: form.notes.trim() || null,
        date: form.date,
        time: form.allDay ? null : (form.time || null),
        all_day: form.allDay,
        remind: form.remind,
        remind_offset_minutes: form.remindOffset,
        repeat: form.repeat,
      }, item);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!item || !onDelete) return;
    setDeleting(true);
    try {
      await onDelete(item);
      onOpenChange(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="schedule-item-dialog">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit reminder' : 'New reminder or event'}</DialogTitle>
          <DialogDescription>Add notes, a repeat rule, and how you want to be reminded.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="si-title">Title</Label>
            <Input
              id="si-title"
              autoFocus
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. Dentist appointment"
              data-testid="schedule-dialog-title-input"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="si-notes">Notes</Label>
            <Textarea
              id="si-notes"
              value={form.notes}
              onChange={(e) => set({ notes: e.target.value })}
              placeholder="Any details worth remembering…"
              rows={3}
              data-testid="schedule-dialog-notes-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="si-date">Date</Label>
              <Input
                id="si-date"
                type="date"
                value={form.date}
                onChange={(e) => set({ date: e.target.value })}
                data-testid="schedule-dialog-date-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="si-time">Time</Label>
              <Input
                id="si-time"
                type="time"
                disabled={form.allDay}
                value={form.time}
                onChange={(e) => set({ time: e.target.value })}
                data-testid="schedule-dialog-time-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <Label htmlFor="si-allday" className="cursor-pointer">All day (no specific time)</Label>
            <Switch
              id="si-allday"
              checked={form.allDay}
              onCheckedChange={(v) => set({ allDay: v, time: v ? '' : form.time })}
              data-testid="schedule-dialog-allday-switch"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <Label htmlFor="si-remind" className="cursor-pointer">Remind me</Label>
            <Switch
              id="si-remind"
              checked={form.remind}
              onCheckedChange={(v) => set({ remind: v })}
              data-testid="schedule-dialog-remind-switch"
            />
          </div>

          {form.remind && (
            <div className="space-y-1.5">
              <Label>Remind me</Label>
              <Select value={String(form.remindOffset)} onValueChange={(v) => set({ remindOffset: Number(v) })}>
                <SelectTrigger data-testid="schedule-dialog-remind-offset-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REMIND_OFFSET_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Repeat</Label>
            <Select value={form.repeat} onValueChange={(v) => set({ repeat: v })}>
              <SelectTrigger data-testid="schedule-dialog-repeat-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {REPEAT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="flex items-center sm:justify-between gap-2">
          {item && onDelete ? (
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive hover:bg-destructive/10 mr-auto"
              onClick={handleDelete}
              disabled={deleting || saving}
              data-testid="schedule-dialog-delete-button"
            >
              {deleting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
              Delete
            </Button>
          ) : <span />}
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="schedule-dialog-cancel-button">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || !form.title.trim()} data-testid="schedule-dialog-save-button">
              {saving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ScheduleItemDialog;
