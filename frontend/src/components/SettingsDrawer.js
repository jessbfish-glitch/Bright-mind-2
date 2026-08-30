import { Moon, Sun, LogOut, Eye, Type, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { usePrefs } from '@/contexts/PrefsContext';
import { useAuth } from '@/contexts/AuthContext';

export default function SettingsDrawer({ open, onOpenChange, onLogout }) {
  const { theme, setTheme, focusMode, setFocusMode, dyslexia, setDyslexia, fontSize, setFontSize } = usePrefs();
  const { user } = useAuth();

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
              variant="outline" className="w-full gap-2 rounded-xl"
              onClick={onLogout}
              data-testid="signout-button"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const Section = ({ title, children }) => (
  <div>
    <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-3">{title}</div>
    {children}
  </div>
);
