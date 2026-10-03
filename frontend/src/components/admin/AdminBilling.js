import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminAPI } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as ChartTooltip, CartesianGrid,
} from 'recharts';
import {
  DollarSign, Users, TrendingUp, RefreshCw, TicketPercent, Plus, Loader2, Ban, CheckCircle2,
} from 'lucide-react';

const money = (cents, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'usd').toUpperCase() }).format((cents || 0) / 100);

const dateFmt = (unix) => (unix ? new Date(unix * 1000).toLocaleDateString() : '—');

// ---------------- Earnings ----------------

export const EarningsCard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    AdminAPI.earnings()
      .then(({ data }) => setData(data))
      .catch((e) => setError(e?.response?.data?.detail || 'Could not load earnings'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <Card className="p-6 rounded-2xl border border-border space-y-4" data-testid="admin-earnings-card">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl font-semibold">Earnings</h2>
          {data?.mode && (
            <Badge variant="outline" className={data.mode === 'live'
              ? 'border-[hsl(var(--gold))] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]'
              : 'text-muted-foreground'}
              data-testid="admin-earnings-mode-badge">
              {data.mode === 'live' ? 'Live' : 'Test'} mode
            </Badge>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1"
                data-testid="admin-earnings-refresh">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : error ? (
        <div className="text-sm text-muted-foreground py-4 text-center" data-testid="admin-earnings-error">
          {error}
          <div className="mt-2"><Button size="sm" variant="outline" onClick={load}>Try again</Button></div>
        </div>
      ) : data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat icon={Users} label="Active subscribers" value={data.subscribers.active} testid="admin-stat-active" />
            <Stat icon={Users} label="On free trial" value={data.subscribers.trialing} testid="admin-stat-trialing" />
            <Stat icon={TrendingUp} label="Monthly revenue (MRR)" value={money(data.active_mrr, data.currency)}
                  sub={data.trial_mrr > 0 ? `+${money(data.trial_mrr, data.currency)} in trials` : null}
                  testid="admin-stat-mrr" />
            <Stat icon={DollarSign} label="Total collected" value={money(data.total_revenue, data.currency)} testid="admin-stat-revenue" />
          </div>

          <div className="text-xs text-muted-foreground">
            {data.total_users} registered users · {data.subscribers.past_due} past due · {data.subscribers.canceled} canceled
          </div>

          {/* Month-by-month revenue */}
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-2">
              Revenue by month
            </div>
            {(!data.monthly || data.monthly.every((m) => !m.amount)) ? (
              <p className="text-sm text-muted-foreground py-2" data-testid="admin-revenue-chart-empty">
                Your growth chart starts with the first paid invoice — it'll fill in month by month.
              </p>
            ) : (
              <div className="h-44" data-testid="admin-revenue-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly.map((m) => ({
                    name: new Date(m.month + '-02').toLocaleDateString(undefined, { month: 'short' }),
                    revenue: m.amount / 100,
                  }))} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                           axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                           axisLine={false} tickLine={false}
                           tickFormatter={(v) => `$${v}`} />
                    <ChartTooltip
                      cursor={{ fill: 'hsl(var(--muted))', opacity: 0.25 }}
                      formatter={(v) => [money(Math.round(v * 100), data.currency), 'Revenue']}
                      contentStyle={{
                        background: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: 12, fontSize: 12,
                      }}
                    />
                    <Bar dataKey="revenue" fill="hsl(var(--gold, 43 74% 49%))" radius={[6, 6, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Recent payments</div>
            {data.recent_payments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-3" data-testid="admin-payments-empty">
                No payments yet — they'll appear here as soon as a subscriber's first invoice is paid.
              </p>
            ) : (
              <Table data-testid="admin-payments-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead className="hidden sm:table-cell">Invoice</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recent_payments.map((p, i) => (
                    <TableRow key={p.number || `${p.email}-${p.created}-${i}`}>
                      <TableCell className="text-sm">{p.email}</TableCell>
                      <TableCell className="text-sm font-medium">{money(p.amount, p.currency)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">{p.number || '—'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{dateFmt(p.created)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </>
      )}
    </Card>
  );
};

const Stat = ({ icon: Icon, label, value, sub, testid }) => (
  <div className="rounded-xl border border-border p-3 bg-card" data-testid={testid}>
    <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
      <Icon className="h-3.5 w-3.5" />
      <span className="text-[11px] uppercase tracking-wide">{label}</span>
    </div>
    <div className="text-xl font-semibold">{value}</div>
    {sub && <div className="text-[11px] text-muted-foreground mt-0.5">{sub}</div>}
  </div>
);

// ---------------- Promo Codes ----------------

const EMPTY_FORM = {
  code: '',
  discount_type: 'percent',
  value: '',
  duration: 'once',
  duration_in_months: '3',
  max_redemptions: '',
};

export const PromoCodesCard = () => {
  const [codes, setCodes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(() => {
    setLoading(true);
    AdminAPI.promoCodes()
      .then(({ data }) => setCodes(data.promo_codes))
      .catch(() => toast.error('Could not load promo codes'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const create = async (e) => {
    e?.preventDefault?.();
    const value = parseFloat(form.value);
    if (!value || value <= 0) { toast.error('Enter a discount value'); return; }
    if (form.discount_type === 'percent' && value > 100) { toast.error('Percentage can be 100 at most'); return; }
    setCreating(true);
    try {
      const body = {
        code: form.code.trim() || null,
        discount_type: form.discount_type,
        value,
        duration: form.duration,
        duration_in_months: form.duration === 'repeating' ? parseInt(form.duration_in_months, 10) || 3 : null,
        max_redemptions: form.max_redemptions ? parseInt(form.max_redemptions, 10) : null,
      };
      const { data } = await AdminAPI.createPromoCode(body);
      toast.success(`Promo code ${data.code} created`);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Could not create promo code');
    } finally {
      setCreating(false);
    }
  };

  const toggle = async (pc) => {
    try {
      await AdminAPI.togglePromoCode(pc.id, !pc.active);
      toast.success(pc.active ? `${pc.code} deactivated` : `${pc.code} reactivated`);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Could not update promo code');
    }
  };

  const describe = (c) => {
    const disc = c.coupon.percent_off != null
      ? `${c.coupon.percent_off}% off`
      : `${money(c.coupon.amount_off, c.coupon.currency)} off`;
    const dur = c.coupon.duration === 'forever' ? 'forever'
      : c.coupon.duration === 'repeating' ? `for ${c.coupon.duration_in_months} months`
      : 'first payment';
    return `${disc} · ${dur}`;
  };

  return (
    <Card className="p-6 rounded-2xl border border-border space-y-4" data-testid="admin-promo-card">
      <div className="flex items-center gap-2">
        <TicketPercent className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
        <h2 className="font-display text-xl font-semibold">Promo codes</h2>
      </div>
      <p className="text-xs text-muted-foreground -mt-2">
        Friends enter these at checkout — the discount applies automatically to their subscription.
      </p>

      {/* Create form */}
      <form onSubmit={create} className="rounded-xl border border-border p-4 space-y-3" data-testid="admin-promo-form">
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <Label className="text-xs">Code (optional)</Label>
            <Input placeholder="e.g. FRIENDS50" value={form.code}
                   onChange={(e) => setF('code', e.target.value.toUpperCase())}
                   data-testid="admin-promo-code-input" />
          </div>
          <div>
            <Label className="text-xs">Discount type</Label>
            <Select value={form.discount_type} onValueChange={(v) => setF('discount_type', v)}>
              <SelectTrigger data-testid="admin-promo-type-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="percent">Percentage off (%)</SelectItem>
                <SelectItem value="amount">Fixed amount off ($)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">{form.discount_type === 'percent' ? 'Percent off' : 'Dollars off'}</Label>
            <Input type="number" min="0.01" step="0.01"
                   placeholder={form.discount_type === 'percent' ? 'e.g. 50' : 'e.g. 5'}
                   value={form.value} onChange={(e) => setF('value', e.target.value)}
                   data-testid="admin-promo-value-input" />
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <Label className="text-xs">Applies</Label>
            <Select value={form.duration} onValueChange={(v) => setF('duration', v)}>
              <SelectTrigger data-testid="admin-promo-duration-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="once">First payment only</SelectItem>
                <SelectItem value="repeating">For several months</SelectItem>
                <SelectItem value="forever">Forever</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {form.duration === 'repeating' && (
            <div>
              <Label className="text-xs">Number of months</Label>
              <Input type="number" min="1" max="36" value={form.duration_in_months}
                     onChange={(e) => setF('duration_in_months', e.target.value)}
                     data-testid="admin-promo-months-input" />
            </div>
          )}
          <div>
            <Label className="text-xs">Max uses (optional)</Label>
            <Input type="number" min="1" placeholder="Unlimited" value={form.max_redemptions}
                   onChange={(e) => setF('max_redemptions', e.target.value)}
                   data-testid="admin-promo-max-input" />
          </div>
        </div>
        <Button type="submit" disabled={creating} className="bm-gold-shimmer-bg text-black gap-1"
                data-testid="admin-promo-create-button">
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Plus className="h-4 w-4" /> Create code</>}
        </Button>
      </form>

      {/* Existing codes */}
      {loading ? (
        <div className="space-y-2">{[0, 1].map((i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
      ) : !codes || codes.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-3" data-testid="admin-promo-empty">
          No promo codes yet — create your first one above.
        </p>
      ) : (
        <div className="space-y-2" data-testid="admin-promo-list">
          {codes.map((c) => (
            <div key={c.id}
                 className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-2.5"
                 data-testid={`admin-promo-item-${c.code}`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-sm">{c.code}</span>
                  {c.active
                    ? <Badge variant="outline" className="border-[hsl(var(--gold))] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] text-[10px]">Active</Badge>
                    : <Badge variant="outline" className="text-muted-foreground text-[10px]">Inactive</Badge>}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {describe(c)} · {c.times_redeemed} used{c.max_redemptions ? ` of ${c.max_redemptions}` : ''}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => toggle(c)} className="gap-1 shrink-0"
                      data-testid={`admin-promo-toggle-${c.code}`}>
                {c.active ? <><Ban className="h-3.5 w-3.5" /> Deactivate</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Activate</>}
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
