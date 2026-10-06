import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { AdminAPI } from '@/lib/api';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Sparkles, ShieldCheck, LogOut, Loader2, ArrowLeft, KeyRound, Search, Mail, Copy, CheckCircle2, UserX, Construction } from 'lucide-react';
import { EarningsCard, PromoCodesCard } from '@/components/admin/AdminBilling';
import { STUDIOS } from '@/lib/studios';

const FEATURE_LIST = [
  ['image_gen', 'Image generation'],
  ['audio',     'Audio transcription'],
  ['share_links', 'Shareable links'],
  ['vision',    'Vision (image upload)'],
  ['pdf',       'PDF reading'],
  ['analyze',   'Analyze mode'],
  ['journal',   'Journal mode'],
  ['story',     'Story mode'],
  ['ad',          'Ad Generator'],
  ['music_video', 'Music Video Generator'],
];

const DEFAULT_MODES = [
  ['chat', 'Chat'],
  ['journal', 'Journal'],
  ['story', 'Story'],
  ['analyze', 'Analyze'],
  ['ad', 'Ad Gen'],
  ['music_video', 'Music Video'],
  ['vision', 'Vision'],
  ['pdf', 'PDF'],
  ['image', 'Imagine'],
];

const ACCENTS = [
  { key: 'pop-lime', label: 'Lime accent (Journal · Vision)', hint: 'e.g. 78 55% 36%' },
  { key: 'pop-red',  label: 'Red accent (Story · Ad · MV)',   hint: 'e.g. 358 68% 42%' },
  { key: 'pop-teal', label: 'Teal accent (Analyze · PDF)',    hint: 'e.g. 185 60% 28%' },
];

export default function AdminPage() {
  // No more localStorage token check — auth is purely cookie-based now.
  // We start with `authed=null` (unknown) and flip to true/false after /admin/me.
  const [authed, setAuthed] = useState(null);
  const [bootChecking, setBootChecking] = useState(true);

  useEffect(() => {
    let cancel = false;
    AdminAPI.me()
      .then(() => { if (!cancel) setAuthed(true); })
      .catch(() => {
        if (!cancel) setAuthed(false);
      })
      .finally(() => { if (!cancel) setBootChecking(false); });
    return () => { cancel = true; };
  }, []);

  if (bootChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-[hsl(var(--gold))]" />
      </div>
    );
  }

  const handleLogout = async () => {
    try { await AdminAPI.logout(); }
    catch (err) {
      // Logout failure is non-fatal — we still clear local state below.
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[admin] logout request failed (clearing local state anyway):', err);
      }
    }
    setAuthed(false);
  };

  return authed
    ? <AdminDashboard onLogout={handleLogout} />
    : <AdminLogin onSuccess={() => setAuthed(true)} />;
}

function AdminLogin({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e?.preventDefault?.();
    if (!username || !password) {
      toast.error('Enter username and password');
      return;
    }
    setBusy(true);
    try {
      await AdminAPI.login(username.trim(), password);
      // Cookie is set server-side. No client-side token storage needed.
      toast.success('Welcome, admin');
      onSuccess();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background bm-hero-glow px-4">
      <Card className="w-full max-w-md p-7 rounded-2xl border border-border shadow-xl bg-card relative overflow-hidden">
        <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[hsl(var(--gold))]/10 blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
          <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Admin</span>
        </div>
        <h1 className="font-display text-3xl font-semibold mb-1">Sign in to the cockpit</h1>
        <p className="text-sm text-muted-foreground mb-5">Configure BrightMind in real-time. This area is private.</p>
        <form onSubmit={submit} className="space-y-3" data-testid="admin-login-form">
          <div>
            <Label htmlFor="admin-user" className="text-xs">Username</Label>
            <Input id="admin-user" autoFocus autoComplete="username"
                   value={username} onChange={(e) => setUsername(e.target.value)}
                   data-testid="admin-username-input" />
          </div>
          <div>
            <Label htmlFor="admin-pass" className="text-xs">Password</Label>
            <Input id="admin-pass" type="password" autoComplete="current-password"
                   value={password} onChange={(e) => setPassword(e.target.value)}
                   data-testid="admin-password-input" />
          </div>
          <Button type="submit" disabled={busy} className="w-full bm-gold-shimmer-bg text-black mt-2"
                  data-testid="admin-login-submit">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4 mr-2" /> Enter dashboard</>}
          </Button>
        </form>
        <div className="mt-5 text-center">
          <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Back to app
          </Link>
        </div>
      </Card>
    </div>
  );
}

function AdminDashboard({ onLogout }) {
  const { refresh: refreshGlobal } = useAppSettings();
  const [settings, setSettings] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AdminAPI.getSettings()
      .then(({ data }) => setSettings(data))
      .catch(() => toast.error('Could not load settings'))
      .finally(() => setLoading(false));
  }, []);

  const set = (path, value) => {
    setSettings((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      let obj = next;
      const parts = path.split('.');
      for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
      obj[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const setStudioFreeze = (studioKey, patch) => {
    setSettings((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      next.frozen_studios = next.frozen_studios || {};
      next.frozen_studios[studioKey] = {
        frozen: false,
        message: '',
        ...(next.frozen_studios[studioKey] || {}),
        ...patch,
      };
      return next;
    });
  };

  const save = async () => {
    if (!settings) return;
    setBusy(true);
    try {
      const payload = {
        app_name: settings.app_name,
        tagline: settings.tagline,
        default_mode: settings.default_mode,
        features: settings.features,
        accent_overrides: settings.accent_overrides || {},
        admin_notice: settings.admin_notice || '',
        frozen_studios: settings.frozen_studios || {},
      };
      const { data } = await AdminAPI.saveSettings(payload);
      setSettings(data);
      refreshGlobal();
      toast.success('Settings saved — clients will see updates on refresh');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-[hsl(var(--gold))]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="admin-dashboard">
      <header className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg bm-gold-shimmer-bg flex items-center justify-center text-black">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Admin cockpit</div>
              <div className="text-[11px] text-muted-foreground tracking-[0.14em] uppercase">Runtime settings</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border" data-testid="admin-back-to-app">
              <ArrowLeft className="h-3 w-3" /> Back to app
            </Link>
            <Button variant="outline" size="sm" onClick={onLogout} className="gap-1" data-testid="admin-logout-button">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 py-7 space-y-6">
        <EarningsCard />
        <PromoCodesCard />

        <Card className="p-6 rounded-2xl border border-border space-y-4">
          <h2 className="font-display text-xl font-semibold">Branding</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">App name</Label>
              <Input value={settings.app_name} onChange={(e) => set('app_name', e.target.value)}
                     data-testid="admin-app-name-input" />
            </div>
            <div>
              <Label className="text-xs">Tagline</Label>
              <Input value={settings.tagline} onChange={(e) => set('tagline', e.target.value)}
                     data-testid="admin-tagline-input" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Default mode for new chats</Label>
            <Select value={settings.default_mode} onValueChange={(v) => set('default_mode', v)}>
              <SelectTrigger className="max-w-xs" data-testid="admin-default-mode-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DEFAULT_MODES.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-border space-y-3">
          <h2 className="font-display text-xl font-semibold">Feature toggles</h2>
          <p className="text-xs text-muted-foreground">Disable a feature to hide it across the app for everyone.</p>
          <div className="grid sm:grid-cols-2 gap-y-2 gap-x-6 pt-1">
            {FEATURE_LIST.map(([k, label]) => (
              <div key={k} className="flex items-center justify-between py-2 border-b border-border/40">
                <Label htmlFor={`feat-${k}`} className="text-sm font-medium">{label}</Label>
                <Switch id={`feat-${k}`}
                        checked={!!settings.features?.[k]}
                        onCheckedChange={(v) => set(`features.${k}`, v)}
                        data-testid={`admin-feature-${k}`} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-border space-y-3">
          <h2 className="font-display text-xl font-semibold flex items-center gap-2">
            <Construction className="h-5 w-5" /> Studio Freeze
          </h2>
          <p className="text-xs text-muted-foreground">Mark a studio Under Construction — regular users see a banner instead of the studio; you can still open it yourself.</p>
          <div className="divide-y divide-border/40">
            {STUDIOS.map((s) => {
              const fs = settings.frozen_studios?.[s.key] || { frozen: false, message: '' };
              return (
                <div key={s.key} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor={`freeze-${s.key}`} className="text-sm font-medium">{s.label}</Label>
                    <Switch
                      id={`freeze-${s.key}`}
                      checked={!!fs.frozen}
                      onCheckedChange={(v) => setStudioFreeze(s.key, { frozen: v })}
                      data-testid={`admin-freeze-${s.key}`}
                    />
                  </div>
                  {fs.frozen && (
                    <Input
                      placeholder="Message shown to users (optional) — e.g. “Back soon with a big upgrade!”"
                      value={fs.message || ''}
                      onChange={(e) => setStudioFreeze(s.key, { message: e.target.value })}
                      className="text-sm"
                      data-testid={`admin-freeze-message-${s.key}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-border space-y-3">
          <h2 className="font-display text-xl font-semibold">Mode accent overrides</h2>
          <p className="text-xs text-muted-foreground">HSL string format only — leave blank to use the default.</p>
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            {ACCENTS.map(({ key, label, hint }) => (
              <div key={key} className="flex items-center gap-3">
                <div className="h-7 w-7 rounded-md border border-border shrink-0"
                     style={{ background: `hsl(${settings.accent_overrides?.[key] || `var(--${key})`})` }}
                     aria-hidden />
                <div className="flex-1">
                  <Label className="text-xs">{label}</Label>
                  <Input
                    placeholder={hint}
                    value={settings.accent_overrides?.[key] || ''}
                    onChange={(e) => {
                      const next = { ...(settings.accent_overrides || {}) };
                      const v = e.target.value.trim();
                      if (v) next[key] = v; else delete next[key];
                      set('accent_overrides', next);
                    }}
                    data-testid={`admin-accent-${key}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-border space-y-3">
          <h2 className="font-display text-xl font-semibold">Admin notice</h2>
          <p className="text-xs text-muted-foreground">Internal note shown on the dashboard. Not visible to regular users.</p>
          <Textarea rows={3} value={settings.admin_notice || ''}
                    onChange={(e) => set('admin_notice', e.target.value)}
                    data-testid="admin-notice-textarea" />
        </Card>

        <AdminSecurityCard />
        <AdminUserLookupCard />

        <div className="sticky bottom-4 z-10">
          <div className="flex justify-end">
            <Button onClick={save} disabled={busy} className="bm-gold-shimmer-bg text-black px-6 shadow-lg"
                    data-testid="admin-save-button">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4 mr-2" /> Save changes</>}
            </Button>
          </div>
        </div>

        {settings.updated_at && (
          <p className="text-xs text-muted-foreground text-center pt-1">
            Last updated {new Date(settings.updated_at).toLocaleString()} by {settings.updated_by}
          </p>
        )}
      </main>
    </div>
  );
}

function AdminSecurityCard() {
  const [current, setCurrent] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!current || !next) {
      toast.error('Fill in your current and new password');
      return;
    }
    if (next.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (next !== confirm) {
      toast.error("New password and confirmation don't match");
      return;
    }
    setSaving(true);
    try {
      await AdminAPI.changePassword(current, next, newUsername.trim() || undefined);
      toast.success('Admin credentials updated \u2014 use them next time you sign in');
      setCurrent(''); setNext(''); setConfirm(''); setNewUsername('');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6 rounded-2xl border border-border space-y-3">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-display text-xl font-semibold">Cockpit login</h2>
      </div>
      <p className="text-xs text-muted-foreground">
        Change the username/password used to sign in to this cockpit. Takes effect immediately \u2014 no restart needed.
      </p>
      <div className="grid sm:grid-cols-2 gap-4 pt-1">
        <div>
          <Label className="text-xs">Current password</Label>
          <Input type="password" autoComplete="current-password" value={current}
                 onChange={(e) => setCurrent(e.target.value)}
                 data-testid="admin-security-current-input" />
        </div>
        <div>
          <Label className="text-xs">New username (optional)</Label>
          <Input placeholder="Leave blank to keep current username" value={newUsername}
                 onChange={(e) => setNewUsername(e.target.value)}
                 data-testid="admin-security-username-input" />
        </div>
        <div>
          <Label className="text-xs">New password</Label>
          <Input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={next}
                 onChange={(e) => setNext(e.target.value)}
                 data-testid="admin-security-new-input" />
        </div>
        <div>
          <Label className="text-xs">Confirm new password</Label>
          <Input type="password" autoComplete="new-password" value={confirm}
                 onChange={(e) => setConfirm(e.target.value)}
                 data-testid="admin-security-confirm-input" />
        </div>
      </div>
      <div className="flex justify-end pt-1">
        <Button onClick={submit} disabled={saving} variant="outline" className="gap-2" data-testid="admin-security-submit">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <><KeyRound className="h-4 w-4" /> Update login</>}
        </Button>
      </div>
    </Card>
  );
}

function AdminUserLookupCard() {
  const [email, setEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [user, setUser] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [settingPassword, setSettingPassword] = useState(false);

  const [sendingEmail, setSendingEmail] = useState(false);
  const [devResetLink, setDevResetLink] = useState(null);
  const [copied, setCopied] = useState(false);

  const search = async (e) => {
    e?.preventDefault?.();
    if (!email.trim()) { toast.error('Enter an email to look up'); return; }
    setSearching(true);
    setNotFound(false);
    setDevResetLink(null);
    try {
      const { data } = await AdminAPI.lookupUser(email.trim());
      setUser(data);
    } catch (e) {
      setUser(null);
      setNotFound(true);
    } finally {
      setSearching(false);
    }
  };

  const setPasswordDirectly = async () => {
    if (newPassword.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error("Passwords don't match"); return; }
    setSettingPassword(true);
    try {
      await AdminAPI.resetUserPassword(user.id, newPassword);
      toast.success(`Password updated for ${user.email} — no old password was needed`);
      setNewPassword(''); setConfirmPassword('');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not set password');
    } finally {
      setSettingPassword(false);
    }
  };

  const sendResetEmail = async () => {
    setSendingEmail(true);
    setDevResetLink(null);
    try {
      const { data } = await AdminAPI.sendUserResetEmail(user.id);
      if (data?.dev_reset_link) {
        setDevResetLink(data.dev_reset_link);
        toast.success('Reset link generated (email delivery not connected yet — link shown below)');
      } else {
        toast.success(`Reset email sent to ${user.email}`);
      }
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not send reset email');
    } finally {
      setSendingEmail(false);
    }
  };

  const copyLink = async () => {
    if (!devResetLink) return;
    try {
      await navigator.clipboard.writeText(devResetLink);
      setCopied(true);
      toast.success('Link copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — select and copy manually');
    }
  };

  return (
    <Card className="p-6 rounded-2xl border border-border space-y-3" data-testid="admin-user-lookup-card">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-display text-xl font-semibold">Reset a user's password</h2>
      </div>
      <p className="text-xs text-muted-foreground">
        Look up any app user by email, then either set a specific new password for them directly, or
        send them the same reset-password email users get themselves. Neither needs their old password.
      </p>

      <form onSubmit={search} className="flex gap-2 pt-1">
        <Input
          placeholder="user@example.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setUser(null); setNotFound(false); }}
          data-testid="admin-user-lookup-email-input"
        />
        <Button type="submit" disabled={searching} variant="outline" className="gap-2 shrink-0" data-testid="admin-user-lookup-search-button">
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Look up
        </Button>
      </form>

      {notFound && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2" data-testid="admin-user-lookup-not-found">
          <UserX className="h-4 w-4" /> No user found with that email.
        </div>
      )}

      {user && (
        <div className="rounded-xl border border-border p-4 space-y-4 mt-2" data-testid="admin-user-lookup-result">
          <div>
            <div className="text-sm font-medium" data-testid="admin-user-lookup-result-name">{user.name || user.email}</div>
            <div className="text-xs text-muted-foreground" data-testid="admin-user-lookup-result-email">{user.email}</div>
            {user.is_admin && <span className="inline-block mt-1 text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary">Admin</span>}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">New password</Label>
              <Input
                type="password" placeholder="At least 6 characters" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                data-testid="admin-user-lookup-new-password-input"
              />
            </div>
            <div>
              <Label className="text-xs">Confirm new password</Label>
              <Input
                type="password" placeholder="Type it again" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                data-testid="admin-user-lookup-confirm-password-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={setPasswordDirectly} disabled={settingPassword || !newPassword}
              className="gap-2" data-testid="admin-user-lookup-set-password-button"
            >
              {settingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Set this password
            </Button>
            <Button
              onClick={sendResetEmail} disabled={sendingEmail}
              variant="outline" className="gap-2" data-testid="admin-user-lookup-send-email-button"
            >
              {sendingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Send reset email instead
            </Button>
          </div>

          {devResetLink && (
            <div className="rounded-lg border border-dashed border-border bg-secondary/40 p-3 space-y-2" data-testid="admin-user-lookup-dev-link-box">
              <p className="text-xs text-muted-foreground">
                Email delivery isn't connected yet — here's the reset link to share with the user manually:
              </p>
              <div className="flex items-center gap-2">
                <Input readOnly value={devResetLink} className="text-xs h-9" data-testid="admin-user-lookup-dev-link-input" />
                <Button type="button" size="icon" variant="outline" className="h-9 w-9 shrink-0" onClick={copyLink} data-testid="admin-user-lookup-copy-link-button">
                  {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
