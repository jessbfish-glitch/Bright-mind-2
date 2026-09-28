import { Moon, Sun, LogOut, Eye, Type, CreditCard, KeyRound, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { usePrefs } from '@/contexts/PrefsContext';
import { useAuth } from '@/contexts/AuthContext';
import { AuthAPI } from '@/lib/api';

export default function SettingsDrawer({ open, onOpenChange, onLogout }) {
  const { theme, setTheme, focusMode, setFocusMode, dyslexia, setDyslexia, fontSize, setFontSize } = usePrefs();
  const { user } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md" data-testid="settings-drawer">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Settings</SheetTitle>
          <SheetDescription>Make BrightMind feel just right for you.</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Theme */}
          <Section title="Appearance">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <div>
                  <div className="font-medium text-sm">Dark mode</div>
                  <div className="text-xs text-muted-foreground">Reduce glare in low light.</div>
                </div>
              </div>
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={(v) => setTheme(v ? 'dark' : 'light')}
                data-testid="theme-toggle"
              />
            </div>
          </Section>

          <Separator />

          {/* Focus mode */}
          <Section title="Focus">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Eye className="h-4 w-4" />
                <div>
                  <div className="font-medium text-sm">Focus mode</div>
                  <div className="text-xs text-muted-foreground">Hides the sidebar so you can think.</div>
                </div>
              </div>
              <Switch checked={focusMode} onCheckedChange={setFocusMode} data-testid="focus-mode-switch" />
            </div>
          </Section>

          <Separator />

          {/* Typography */}
          <Section title="Typography">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Type className="h-4 w-4" />
                <div>
                  <div className="font-medium text-sm">Dyslexia-friendly font</div>
                  <div className="text-xs text-muted-foreground">Atkinson Hyperlegible, increased line height.</div>
                </div>
              </div>
              <Switch checked={dyslexia} onCheckedChange={setDyslexia} data-testid="dyslexia-font-toggle" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium">Font size</span>
                <span className="text-muted-foreground">{fontSize}px</span>
              </div>
              <Slider
                value={[fontSize]}
                min={14} max={20} step={1}
                onValueChange={([v]) => setFontSize(v)}
                data-testid="font-size-slider"
              />
            </div>
          </Section>

          <Separator />

          {/* Account */}
          <Section title="Account">
            <div className="text-sm mb-3">
              <div className="font-medium">{user?.name}</div>
              <div className="text-muted-foreground">{user?.email}</div>
            </div>
            <Button
              asChild variant="outline" className="w-full gap-2 rounded-xl mb-2"
              data-testid="manage-subscription-button"
            >
              <Link to="/billing" onClick={() => onOpenChange?.(false)}>
                <CreditCard className="h-4 w-4" /> Manage subscription
              </Link>
            </Button>
            <Button
              variant="outline" className="w-full gap-2 rounded-xl mb-2"
              onClick={() => setPwOpen(true)}
              data-testid="change-password-open-button"
            >
              <KeyRound className="h-4 w-4" /> Change password
            </Button>
            <Button
              variant="outline" className="w-full gap-2 rounded-xl"
              onClick={onLogout}
              data-testid="signout-button"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </Section>
        </div>
      </SheetContent>

      <ChangePasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </Sheet>
  );
}

function ChangePasswordDialog({ open, onOpenChange }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => { setCurrent(''); setNext(''); setConfirm(''); };

  const submit = async () => {
    if (!current || !next) {
      toast.error('Fill in your current and new password');
      return;
    }
    if (next.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (next !== confirm) {
      toast.error("New password and confirmation don't match");
      return;
    }
    setSaving(true);
    try {
      await AuthAPI.changePassword(current, next);
      toast.success('Password changed — use it next time you sign in');
      reset();
      onOpenChange(false);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent data-testid="change-password-dialog">
        <DialogHeader>
          <DialogTitle>Change your password</DialogTitle>
          <DialogDescription>You'll stay signed in on this device — just use the new password next time.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div>
            <Label htmlFor="cp-current">Current password</Label>
            <Input
              id="cp-current" type="password" autoComplete="current-password"
              value={current} onChange={(e) => setCurrent(e.target.value)}
              data-testid="change-password-current-input"
            />
          </div>
          <div>
            <Label htmlFor="cp-new">New password</Label>
            <Input
              id="cp-new" type="password" autoComplete="new-password"
              value={next} onChange={(e) => setNext(e.target.value)}
              placeholder="At least 6 characters"
              data-testid="change-password-new-input"
            />
          </div>
          <div>
            <Label htmlFor="cp-confirm">Confirm new password</Label>
            <Input
              id="cp-confirm" type="password" autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)}
              data-testid="change-password-confirm-input"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="change-password-cancel">Cancel</Button>
          <Button onClick={submit} disabled={saving} data-testid="change-password-submit">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save password'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const Section = ({ title, children }) => (
  <div>
    <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-3">{title}</div>
    {children}
  </div>
);
