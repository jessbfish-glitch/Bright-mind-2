import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon, ArrowRight, Brain, Zap, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { PublicFooter } from '@/components/PublicFooter';

// Exactly the 12 studio roots the router actually declares — kept in sync
// with lib/studios.js on purpose. "Chat" is deliberately NOT listed here:
// it isn't its own route, it's the default view inside every studio below.
const STUDIO_GROUPS = [
  {
    name: 'Create',
    items: [
      { name: 'Writing', desc: 'journals, stories, memoirs, and full books' },
      { name: 'Songwriting', desc: 'lyrics, chord ideas, and video treatments' },
      { name: 'Tarot', desc: 'readings and a personal star chart' },
    ],
  },
  {
    name: 'Understand',
    items: [
      { name: 'Analysis', desc: 'decodes conversations, images, and documents' },
      { name: 'Self-Improvement', desc: 'growth patterns, red flags, and action plans' },
      { name: 'Face Analysis', desc: 'a detailed report from your own photo' },
    ],
  },
  {
    name: 'Organise',
    items: [
      { name: 'Financial', desc: 'breaks down bills and builds a budget' },
      { name: 'Shopping', desc: 'compares products and decodes labels' },
      { name: 'Skin Studio', desc: 'tracks a skincare routine over time' },
      { name: 'Animal Kingdom', desc: 'pet care guidance and wildlife facts' },
      { name: 'Library', desc: 'everything you\u2019ve saved, in one gallery' },
      { name: 'Schedule', desc: 'reminders, events, and alarms' },
    ],
  },
];

export default function AuthPage() {
  const { login, signup, loading } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (mode === 'login') await login(email, password);
      else await signup(email, password, name);
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
      nav('/');
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Something went wrong';
      toast.error(String(msg));
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-background">
    <div className="w-full flex flex-1">
      {/* Left marketing panel - desktop only */}
      <div className="hidden lg:flex w-1/2 relative bm-hero-glow overflow-hidden">
        <div className="bm-noise absolute inset-0" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full overflow-y-auto">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl flex items-center justify-center shadow-lg shadow-black/10 ring-1 ring-black/10 bg-white/95 overflow-hidden">
              <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-9 w-9 object-contain" data-testid="auth-logo-desktop" />
            </div>
            <div>
              <div className="font-display text-xl font-semibold">BrightMind</div>
              <div className="text-xs text-muted-foreground tracking-wide uppercase">All-in-one AI · Uniquely You</div>
            </div>
          </div>

          <div className="max-w-md">
            <h1 className="font-display text-5xl font-semibold tracking-tight mb-4 leading-[1.05]">
              Everything an AI can do. <span className="bm-gold-text">Built in gold.</span>
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed">
              Chat, generate images, analyze pictures, summarize PDFs, and dictate any language — all in one calm, deliberate workspace.
            </p>
            <p className="text-sm mt-3 text-[hsl(var(--gold-bright))]" data-testid="landing-pricing-line">
              Free for your first 3 days — then $10/month for every studio. Cancel anytime before the trial ends and you won't be charged.
            </p>
            <div className="mt-8 space-y-4">
              <Feature icon={<Brain className="h-5 w-5" />} title="Multi-modal" desc="Chat, vision, PDF, image gen — one place." />
              <Feature icon={<Zap className="h-5 w-5" />} title="3-day free trial" desc="Then just $10/month for full access." />
              <Feature icon={<Eye className="h-5 w-5" />} title="Focus mode" desc="Strip away distractions when you need flow." />
            </div>

            <div className="mt-8" data-testid="landing-studio-groups">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">What you can do inside BrightMind</h2>
              <p className="text-[11px] text-muted-foreground mb-3">Chat lives at the top of every studio below — it isn't a separate room.</p>
              <div className="grid grid-cols-1 gap-4">
                {STUDIO_GROUPS.map((group) => (
                  <div key={group.name}>
                    <div className="text-xs font-semibold mb-1 text-[hsl(var(--gold-bright))]">{group.name}</div>
                    <ul className="space-y-0.5">
                      {group.items.map((it) => (
                        <li key={it.name} className="text-[11px] text-muted-foreground leading-snug">
                          <span className="text-foreground font-medium">{it.name}</span> — {it.desc}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground tracking-wide">© BrightMind · Calm AI for busy minds</div>
        </div>
      </div>

      {/* Right auth form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <Card className="w-full max-w-md p-7 rounded-2xl shadow-sm border-border">
          <div className="flex items-center gap-3 lg:hidden mb-6">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center ring-1 ring-black/10 bg-white/95 overflow-hidden">
              <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-8 w-8 object-contain" data-testid="auth-logo-mobile" />
            </div>
            <div>
              <div className="font-display text-lg font-semibold">BrightMind</div>
              <div className="text-xs text-muted-foreground tracking-wide uppercase">BrightMind · Uniquely You</div>
            </div>
          </div>
          <h2 className="font-display text-2xl font-semibold mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            {mode === 'login' ? 'Sign in to continue your conversations.' : 'It only takes a few seconds.'}
          </p>
          {mode === 'signup' && (
            <p className="text-xs rounded-lg px-3 py-2 mb-4 bg-[hsl(var(--gold))]/10 text-foreground" data-testid="signup-pricing-line">
              Every studio is free for 3 days, then $10/month — cancel anytime before the trial ends and you won't be charged.
            </p>
          )}

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm">Display name</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name" type="text" placeholder="What should we call you?"
                    value={name} onChange={(e) => setName(e.target.value)}
                    className="pl-9 h-11 rounded-xl"
                    data-testid="auth-name-input"
                  />
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm">
                {mode === 'login' ? 'Email or username' : 'Email'}
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  // In login mode we accept aliases like "honored guest".
                  // Signup still requires a valid email.
                  type={mode === 'login' ? 'text' : 'email'}
                  required
                  autoComplete={mode === 'login' ? 'username' : 'email'}
                  placeholder={mode === 'login' ? 'you@example.com or honored guest' : 'you@example.com'}
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-11 rounded-xl"
                  data-testid="auth-email-input"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm">Password</Label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => nav('/forgot-password')}
                    className="text-xs font-medium text-primary hover:underline"
                    data-testid="auth-forgot-password-link"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password" type="password" required
                  // Only enforce the 6-char minimum on signup so short
                  // legacy passwords (guest alias) can still sign in.
                  minLength={mode === 'signup' ? 6 : 1}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={mode === 'login' ? 'Your password' : 'At least 6 characters'}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 h-11 rounded-xl"
                  data-testid="auth-password-input"
                />
              </div>
            </div>
            <Button
              type="submit" disabled={loading}
              className="w-full h-11 rounded-xl text-base font-medium gap-2"
              data-testid="auth-submit-button"
            >
              {loading ? 'Just a sec…' : (mode === 'login' ? 'Sign in' : 'Create account')}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <div className="text-sm text-muted-foreground text-center mt-6">
            {mode === 'login' ? "New here?" : 'Already have an account?'}{' '}
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              data-testid="auth-switch-link"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </div>
        </Card>
      </div>
    </div>
      <PublicFooter />
    </div>
  );
}

const Feature = ({ icon, title, desc }) => (
  <div className="flex items-start gap-3">
    <div className="h-9 w-9 rounded-lg bg-card border border-[hsl(var(--gold))]/30 flex items-center justify-center text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] shrink-0 shadow-sm">
      {icon}
    </div>
    <div>
      <div className="font-medium">{title}</div>
      <div className="text-sm text-muted-foreground">{desc}</div>
    </div>
  </div>
);
