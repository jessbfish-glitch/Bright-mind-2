/**
 * BudgetPage — "The Vault". Quick quiz on income/expenses/goals → seeds a
 * chat with a fully-loaded personalized budget plan. Zero backend cost.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Loader2, PiggyBank } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI } from '@/lib/api';

const GOALS = ['Pay off debt', 'Build an emergency fund', 'Save for a big purchase', 'Just stop overspending', 'Start investing'];

function Chip({ on, onClick, children, testid }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testid}
      className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
        on
          ? 'bg-[hsl(var(--pop-teal))] text-white border-[hsl(var(--pop-teal))]'
          : 'border-border text-muted-foreground hover:border-[hsl(var(--pop-teal))]/60'
      }`}
    >
      {children}
    </button>
  );
}

export default function BudgetPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [income, setIncome] = useState('');
  const [expenses, setExpenses] = useState('');
  const [debt, setDebt] = useState('');
  const [goal, setGoal] = useState('');
  const [notes, setNotes] = useState('');

  const buildPrompt = () => {
    const bullets = [
      income   ? `• Monthly take-home income: ${income}` : null,
      expenses ? `• Known monthly expenses: ${expenses}` : null,
      debt     ? `• Outstanding debt: ${debt}` : null,
      goal     ? `• Main goal: ${goal}` : null,
      notes    ? `• Other context: ${notes}` : null,
    ].filter(Boolean).join('\n');
    return [
      'I need a real, personalized monthly budget based on my numbers below.',
      '',
      bullets || '• (No details provided yet — ask me what you need to know.)',
      '',
      'Please deliver:',
      '1) A category-by-category monthly budget (housing, food, transport, debt, savings, fun money) with actual dollar amounts that add up to my income.',
      '2) If I mentioned debt, a payoff order (highest-interest-first or snowball, whichever fits) with a rough payoff timeline.',
      '3) Three specific, realistic cuts I could make this month if money is tight.',
      '4) A simple weekly check-in habit to stay on track.',
      '5) End with one encouraging, non-judgmental note — money stress is hard, keep it human.',
    ].join('\n');
  };

  const start = async () => {
    if (!income.trim()) { toast.error('At least enter your monthly income to get started'); return; }
    setBusy(true);
    try {
      const { data: conv } = await ConvAPI.create(`Budget plan — ${goal || 'my numbers'}`, 'chat');
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({
        mode: 'chat', genre: null, prompt: buildPrompt(),
      }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedStudioShell slug="financial/budget" backTo="/studio/financial" backLabel="Financial Studio" testId="financial-budget">
      <Card className="mt-4 magical-card" data-testid="financial-budget-quiz-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PiggyBank className="h-4 w-4" /> Your numbers</CardTitle>
          <CardDescription>Fill in what you know — the more you tell me, the more specific the plan.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Monthly take-home income</Label>
              <Input value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. $3,200/month" data-testid="financial-budget-income" />
            </div>
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Outstanding debt (optional)</Label>
              <Input value={debt} onChange={(e) => setDebt(e.target.value)} placeholder="e.g. $4,000 credit card at 22% APR" data-testid="financial-budget-debt" />
            </div>
          </div>

          <div>
            <Label className="text-[11px] uppercase tracking-wider">Known monthly expenses (optional)</Label>
            <Textarea
              value={expenses}
              onChange={(e) => setExpenses(e.target.value)}
              placeholder="e.g. Rent $1,200, car payment $310, groceries ~$450, subscriptions ~$60"
              rows={2}
              data-testid="financial-budget-expenses"
            />
          </div>

          <div>
            <Label className="text-[11px] uppercase tracking-wider">Main goal</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {GOALS.map((g) => (
                <Chip key={g} on={goal === g} onClick={() => setGoal(goal === g ? '' : g)} testid={`financial-budget-goal-${g.split(' ')[0].toLowerCase()}`}>{g}</Chip>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-[11px] uppercase tracking-wider">Anything else worth knowing (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. income varies month to month, supporting a kid, one-time move coming up"
              rows={2}
              data-testid="financial-budget-notes"
            />
          </div>

          <Button disabled={busy} onClick={start} className="w-full magical-btn" data-testid="financial-budget-start">
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Build my budget plan
          </Button>
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
