/**
 * StarChartTab — compute a natal chart via Swiss Ephemeris and optionally
 * generate a deep AI interpretation that the user can refine through chat.
 */
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Star, Sparkles, BrainCircuit } from 'lucide-react';
import { toast } from 'sonner';
import { AstroAPI } from '@/lib/api';
import StudioCanvasChat from '@/components/StudioCanvasChat';
import ChartWheel from '@/components/ChartWheel';

export default function StarChartTab() {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('12:00');
  const [city, setCity] = useState('');
  const [chart, setChart] = useState(null);
  const [busy, setBusy] = useState(false);

  const [interpretation, setInterpretation] = useState('');
  const [interpreting, setInterpreting] = useState(false);

  // Load saved chart + interpretation from profile on mount.
  // AstroAPI is a stable module import; setChart / setInterpretation are
  // stable setState refs — none belong in a deps array.
  useEffect(() => {
    AstroAPI.profile().then(({ data }) => {
      if (data?.natal_chart) setChart(data.natal_chart);
      if (data?.chart_interpretation) setInterpretation(data.chart_interpretation);
    }).catch(() => {
      // user has no chart yet; that's fine
    });
    // (CRA's react-hooks/exhaustive-deps correctly does not flag this.)
  }, []);

  const submit = async () => {
    if (!date || !time || !city.trim()) {
      toast.error('Need birth date, time, and city');
      return;
    }
    setBusy(true);
    try {
      const { data } = await AstroAPI.chart({ birth_date: date, birth_time: time, city: city.trim() });
      setChart(data);
      setInterpretation(''); // clear old interpretation when chart changes
      toast.success('Chart computed & saved to your profile');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not compute chart');
    } finally {
      setBusy(false);
    }
  };

  const generateInterpretation = async () => {
    setInterpreting(true);
    try {
      const { data } = await AstroAPI.interpretChart();
      setInterpretation(data.interpretation || '');
      toast.success('Your deep chart reading is ready');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not generate interpretation');
    } finally {
      setInterpreting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1" data-testid="chart-form">
          <CardHeader>
            <CardTitle className="font-display text-xl">Birth data</CardTitle>
            <CardDescription>The more precise the birth time, the more accurate your Ascendant and houses.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Birth date</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="chart-date-input" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Birth time (local)</label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} data-testid="chart-time-input" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Birth city</label>
              <Input
                placeholder="e.g. Nashville, TN or Paris, France"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                data-testid="chart-city-input"
              />
            </div>
            <Button onClick={submit} disabled={busy} className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11" data-testid="chart-submit">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
              {busy ? 'Computing…' : chart ? 'Recompute' : 'Compute my chart'}
            </Button>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Powered by Swiss Ephemeris — the same astronomical engine professional astrologers use. Chart is saved to your profile so the AI can reference it in tarot readings, journal prompts, and story work.
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2" data-testid="chart-result">
          <CardHeader>
            <CardTitle className="font-display text-xl">Your chart</CardTitle>
            <CardDescription>
              {chart ? `${chart.birth?.place || ''} · ${chart.birth?.date} ${chart.birth?.time} (${chart.birth?.tz})` : 'Fill in your birth data to compute.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!chart && (
              <div className="rounded-2xl border-2 border-dashed border-border p-10 text-center text-muted-foreground">
                <Star className="h-7 w-7 mx-auto mb-2" />
                <p className="text-sm">Your natal chart will appear here.</p>
              </div>
            )}
            {chart && (
              <div className="space-y-4" data-testid="chart-rendered">
                <div
                  className="rounded-2xl border p-3 sm:p-5 relative overflow-hidden"
                  style={{
                    borderColor: 'color-mix(in oklab, var(--studio-accent, hsl(45, 92%, 60%)) 40%, transparent)',
                    background:
                      'radial-gradient(140% 100% at 50% 0%, color-mix(in oklab, var(--studio-accent, hsl(45, 92%, 60%)) 8%, transparent), transparent 70%), ' +
                      'radial-gradient(120% 100% at 50% 100%, color-mix(in oklab, var(--studio-accent, hsl(45, 92%, 60%)) 6%, transparent), transparent 70%), ' +
                      'rgba(8, 6, 14, 0.55)',
                  }}
                >
                  <ChartWheel chart={chart} size={560} />
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] text-muted-foreground">
                    <LegendDot color="#f87171" label="Fire" />
                    <LegendDot color="#4ade80" label="Earth" />
                    <LegendDot color="#facc15" label="Air" />
                    <LegendDot color="#22d3ee" label="Water" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <ChartBigStat label="Sun"    sign={chart.sun_sign}    color="gold-bright" />
                  <ChartBigStat label="Moon"   sign={chart.moon_sign}   color="pop-teal"   />
                  <ChartBigStat label="Rising" sign={chart.rising_sign} color="pop-red"    />
                </div>
                <div>
                  <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Planets &amp; points</h4>
                  <div className="rounded-xl border border-border divide-y divide-border text-sm">
                    {(chart.planets || []).map((p) => (
                      <div key={p.name} className="flex items-center justify-between px-3 py-1.5" data-testid={`chart-planet-${p.name.replace(/\s/g, '-').toLowerCase()}`}>
                        <span className="font-medium">{p.name}</span>
                        <span className="text-muted-foreground">
                          {p.sign} {p.degree}°{p.house ? ` · H${p.house}` : ''}{p.retrograde ? ' Rx' : ''}
                        </span>
                      </div>
                    ))}
                    {(!chart.planets || chart.planets.length === 0) && (
                      <div className="px-3 py-2 text-xs text-muted-foreground italic">
                        No planetary data on this saved chart — recompute above to refresh.
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Houses (Placidus)</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
                    {(chart.houses || []).map((h) => (
                      <div key={h.house} className="rounded-md border border-border px-2 py-1 flex justify-between" data-testid={`chart-house-${h.house}`}>
                        <span className="font-medium">H{h.house}</span>
                        <span className="text-muted-foreground">{h.sign}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">
                    Major aspects ({(chart.aspects || []).length})
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(chart.aspects || []).slice(0, 30).map((a, i) => (
                      <Badge key={`${a.a}-${a.type}-${a.b}-${i}`} variant="outline" className="text-[10px]">
                        {a.a} {a.type} {a.b} · {a.orb}°
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {chart && (
        <div className="space-y-3">
          <Card data-testid="chart-interpretation-card" className="border-dashed">
            <CardHeader className="py-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <CardTitle className="font-display text-lg flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-[hsl(var(--gold-bright))]" />
                    Deep AI interpretation
                  </CardTitle>
                  <CardDescription className="text-xs">
                    A reflective, in-depth rundown of your unique placements — symbolic, not predictive. Generated from your exact chart.
                  </CardDescription>
                </div>
                <Button
                  onClick={generateInterpretation}
                  disabled={interpreting}
                  className="bg-[hsl(var(--gold-bright))] text-black hover:bg-[hsl(var(--gold-bright))]/90 gap-2 h-9"
                  data-testid="chart-interpret-button"
                >
                  {interpreting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {interpreting ? 'Reading your sky…' : interpretation ? 'Regenerate' : 'Generate deep interpretation'}
                </Button>
              </div>
            </CardHeader>
          </Card>

          {interpretation || interpreting ? (
            interpreting && !interpretation ? (
              <Card>
                <CardContent className="py-10 text-center text-muted-foreground">
                  <Loader2 className="h-7 w-7 mx-auto mb-2 animate-spin text-[hsl(var(--gold-bright))]" />
                  <p className="text-sm">Reading your sky — synthesizing placements, aspects, and house themes…</p>
                </CardContent>
              </Card>
            ) : (
              <StudioCanvasChat
                kind="star_chart"
                title="Your natal chart rundown"
                canvas={interpretation}
                onCanvasChange={setInterpretation}
                storageKey="star_chart"
                emptyHint='Click "Generate deep interpretation" above to begin.'
                accentVar="gold-bright"
                testId="chart-canvas-chat"
              />
            )
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground" data-testid="chart-interpretation-empty">
                <BrainCircuit className="h-7 w-7 mx-auto mb-2" />
                <p className="text-sm">Click &quot;Generate deep interpretation&quot; for a personalized rundown of your Sun, Moon, Rising, planets, houses, and aspects.</p>
                <p className="text-[11px] mt-2">Takes 30–90 seconds. Saved to your profile. After generation, you can edit it or chat to refine.</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function ChartBigStat({ label, sign, color }) {
  return (
    <div className="rounded-xl border-2 border-border p-3 text-center" style={{ borderColor: `hsl(var(--${color}))` }}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className="font-display text-2xl font-bold mt-0.5" style={{ color: `hsl(var(--${color}))` }}>{sign || '—'}</div>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <div className="inline-flex items-center gap-1.5 uppercase tracking-[0.14em]">
      <span
        className="inline-block h-2 w-2 rounded-full"
        style={{ background: color, boxShadow: `0 0 6px ${color}` }}
      />
      {label}
    </div>
  );
}

