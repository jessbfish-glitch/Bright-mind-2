/**
 * BillBreakdownPage — "The Ledger". Paste a bill or snap a photo, get a
 * line-by-line breakdown, overcharge flags, and a negotiation script.
 * Every action seeds a chat/vision conversation (no new backend).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Receipt, Loader2, Sparkles, Camera } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI } from '@/lib/api';

const ACTIONS = [
  {
    id: 'photo_breakdown',
    title: 'Snap a photo of the bill',
    body: 'Medical, utility, phone, or any itemized bill — I\u2019ll read every line.',
    icon: Camera,
    prompt: 'Look closely at this bill/invoice. Give me: 1) a clean line-by-line breakdown of every charge in plain English, 2) which line items are unusually high or look duplicated, 3) any fees that are commonly negotiable or waivable, and 4) a short summary of what I actually owe and by when. Flag anything that looks like an error.',
  },
  {
    id: 'spot_overcharges',
    title: 'Spot overcharges',
    body: 'Paste the line items — I\u2019ll flag anything that looks inflated, duplicated, or wrong.',
    icon: Sparkles,
    prompt: 'I\u2019m going to paste the line items from a bill in my next message. Go through each one and flag: duplicate charges, fees that are usually waivable, anything priced well above the typical market rate, and anything that looks like a billing error. Then tell me which ones are worth disputing first.',
  },
  {
    id: 'negotiation_script',
    title: 'Write a negotiation script',
    body: 'A call/email script to dispute a charge or ask for a lower rate.',
    icon: Receipt,
    prompt: 'I want to negotiate or dispute a bill/charge. I\u2019ll describe the situation (who the biller is, what the charge is, and why I think it\u2019s wrong or too high) in my next message. Write me a calm, firm phone script AND a short email version I can send, including what to say if they push back once.',
  },
];

export default function BillBreakdownPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');

  const start = async (mode, prompt, title) => {
    setBusy(true);
    try {
      const { data: conv } = await ConvAPI.create(title, mode);
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode, genre: null, prompt }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  const pasteBill = () => {
    const t = text.trim();
    if (!t) { toast.error('Paste the bill text or line items first'); return; }
    start('chat',
      `Here is a bill/invoice I need help with:\n\n${t}\n\nBreak it down line by line in plain English, flag anything that looks overpriced, duplicated, or like an error, and tell me what\u2019s actually worth disputing.`,
      'Bill breakdown');
  };

  return (
    <ThemedStudioShell slug="financial/bills" backTo="/studio/financial" backLabel="Financial Studio" testId="financial-bills">
      <Card className="mt-4 magical-card" data-testid="financial-bills-paste-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg"><Receipt className="h-4 w-4" /> Paste your bill</CardTitle>
          <CardDescription>Copy the line items from any bill, statement, or invoice.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Facility fee $450, ER visit level 4 $1,200, IV supplies $85..."
            rows={5}
            data-testid="financial-bills-paste-input"
          />
          <Button disabled={busy || !text.trim()} onClick={pasteBill} className="w-full magical-btn" data-testid="financial-bills-paste-go">
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Break it down
          </Button>
        </CardContent>
      </Card>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {ACTIONS.map((a) => (
          <Card key={a.id} className="magical-card" data-testid={`financial-bill-action-${a.id}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2"><a.icon className="h-4 w-4" /> {a.title}</CardTitle>
              <CardDescription>{a.body}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                disabled={busy}
                onClick={() => start(a.id === 'photo_breakdown' ? 'vision' : 'chat', a.prompt, a.title)}
                className="w-full magical-btn"
                data-testid={`financial-bill-start-${a.id}`}
              >
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                Start
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </ThemedStudioShell>
  );
}
