/**
 * HelpPage ("Help Paige") — a single, always-reachable guide explaining
 * every studio and which AI helper fits each task.
 *
 * Written to be neurodivergent-friendly and accessible to any age or
 * reading level: short plain sentences, one idea per line, big clear
 * structure, warm/encouraging tone, no jargon walls. Content is driven
 * off the same STUDIOS data the rest of the app uses, so it never drifts
 * out of sync with what's actually in the sidebar.
 */
import { Link } from 'react-router-dom';
import { ArrowLeft, Wand2, MessageCircle, Paperclip, Share2, FileDown, Mic, Image as ImageIcon } from 'lucide-react';
import { STUDIOS } from '@/lib/studios';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PublicFooter } from '@/components/PublicFooter';

// Plain-language "who is this for" line per model. Kept to one short
// sentence each on purpose — no comparisons, no jargon.
const MODELS = [
  { key: 'gpt-5.1', label: 'GPT-5.1', tag: 'Start here', best: 'A great all-round helper for everyday chats and questions.' },
  { key: 'gpt-5.2', label: 'GPT-5.2', tag: 'Extra thoughtful', best: 'Takes a bit more time to give you deeper, more careful answers.' },
  { key: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', tag: 'Best for writing', best: 'Gentle and thoughtful — great for stories, journaling, and feelings.' },
  { key: 'claude-opus-5-5', label: 'Claude Opus 5.5', tag: 'Deepest thinking', best: 'Use this for long, hard problems that need real reasoning.' },
  { key: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', tag: 'Best with photos', best: 'Use this one when you upload photos or documents.' },
  { key: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', tag: 'Fastest', best: 'Quick, simple answers when you just need something fast.' },
];

const IMAGE_MODELS = [
  { label: 'GPT Image 1', best: 'Makes pictures that look real.' },
  { label: 'Nano Banana', best: 'Makes pictures that look drawn or stylized.' },
];

// One short, plain-language recommendation per studio.
const STUDIO_MODEL_HINT = {
  chat: 'Use GPT-5.1 to start.',
  writing: 'Use Claude Sonnet 4.5 for gentle, thoughtful writing.',
  ad: 'Use GPT-5.1 — it\u2019s quick.',
  analysis: 'Use Gemini 2.5 Pro if you\u2019re uploading photos or a document.',
  imagine: 'Use GPT Image 1 for real-looking pictures, Nano Banana for drawn ones.',
  tarot: 'Use GPT-5.2 for a deeper reading.',
  songwriting: 'Use Claude Sonnet 4.5 for lyrics.',
  animalkingdom: 'Use GPT-5.1 — it\u2019s quick.',
  shopping: 'Use Gemini 2.5 Pro if you\u2019re comparing photos.',
  selfimprovement: 'Use GPT-5.2 for a deeper, more thoughtful look.',
  schedule: 'Use GPT-5.1 — it\u2019s quick.',
  financial: 'Use GPT-5.1 for quick help, GPT-5.2 for a negotiation letter.',
};

const STEPS = [
  { icon: MessageCircle, title: 'Pick a studio', text: 'Tap any studio below. It drops you straight into a chat — no extra steps.' },
  { icon: Wand2, title: 'Pick a helper', text: 'At the top, choose which AI helper you want. Not sure? GPT-5.1 is a safe default.' },
  { icon: Paperclip, title: 'Type, talk, or attach', text: 'Type your message, tap the mic to talk instead, or attach photos with the paperclip.' },
  { icon: Share2, title: 'Save or share', text: 'When you\u2019re done, use the Share or PDF button at the top to keep or send your work.' },
];

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] rounded-full pl-2.5 pr-3.5 py-1.5 border border-border font-medium hover:bg-secondary transition-colors"
            data-testid="help-back-link"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Studios
          </Link>
          <div>
            <div className="font-display text-base font-semibold leading-tight">Help &amp; Guide</div>
            <div className="text-[10px] text-muted-foreground tracking-[0.14em] uppercase">Paige, explaining everything simply</div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-12" data-testid="help-page">
        {/* Reassurance + 4 simple steps */}
        <section>
          <h1 className="font-display text-3xl font-bold mb-3">Hi — I&apos;m Paige. Here&apos;s how this all works.</h1>
          <p className="text-base text-muted-foreground leading-relaxed max-w-xl mb-6">
            No pressure, no wrong way to do this. Here are the only 4 things you need to know.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STEPS.map((s, i) => (
              <Card key={s.title} data-testid={`help-step-${i + 1}`}>
                <CardContent className="pt-5 flex gap-3">
                  <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center shrink-0 font-display font-bold text-sm">
                    {i + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-semibold text-sm mb-1">
                      <s.icon className="h-4 w-4 text-muted-foreground" /> {s.title}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{s.text}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Which helper to pick — kept to one line each, biggest/clearest option first */}
        <section data-testid="help-models-section">
          <h2 className="font-display text-xl font-semibold mb-1">Which helper should I pick?</h2>
          <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
            You can change this any time. It{'\u2019'}s never a wrong choice — you can always switch mid-chat.
          </p>
          <div className="space-y-2.5">
            {MODELS.map((m) => (
              <Card key={m.key} data-testid={`help-model-${m.key}`}>
                <CardContent className="py-3.5 flex items-center gap-3 flex-wrap">
                  <span className="font-semibold text-sm min-w-[170px]">{m.label}</span>
                  <Badge variant="outline" className="text-[10px] shrink-0">{m.tag}</Badge>
                  <span className="text-sm text-muted-foreground flex-1">{m.best}</span>
                </CardContent>
              </Card>
            ))}
          </div>

          <h3 className="font-display text-base font-semibold mt-6 mb-2.5 flex items-center gap-2">
            <ImageIcon className="h-4 w-4" /> Making pictures
          </h3>
          <div className="space-y-2.5">
            {IMAGE_MODELS.map((m) => (
              <Card key={m.label} data-testid={`help-image-model-${m.label.toLowerCase().replace(/\s+/g, '-')}`}>
                <CardContent className="py-3.5 flex items-center gap-3">
                  <span className="font-semibold text-sm min-w-[170px]">{m.label}</span>
                  <span className="text-sm text-muted-foreground">{m.best}</span>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2.5 text-sm text-muted-foreground bg-muted/40 rounded-xl p-3.5">
            <Mic className="h-4 w-4 shrink-0" />
            <span>Don&apos;t want to type? Tap the microphone and just talk instead.</span>
          </div>
        </section>

        {/* Every studio — one line, one button, consistent structure every time */}
        <section data-testid="help-studios-section">
          <h2 className="font-display text-xl font-semibold mb-1">Every studio, in plain words</h2>
          <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
            Tap any studio&apos;s name to go straight there.
          </p>
          <div className="space-y-3">
            {STUDIOS.map((s) => {
              const Icon = s.icon;
              const to = s.customRoute || `/studio/${s.key}`;
              return (
                <Card key={s.key} data-testid={`help-studio-${s.key}`}>
                  <CardContent className="py-4">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <Link
                        to={to}
                        className="font-display text-lg font-semibold hover:underline underline-offset-4"
                        data-testid={`help-studio-link-${s.key}`}
                      >
                        {s.label}
                      </Link>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed pl-[46px]">
                      {s.bullets?.[0] || s.description}
                    </p>
                    {STUDIO_MODEL_HINT[s.key] && (
                      <p className="text-xs mt-2 pl-[46px] text-muted-foreground">
                        <b className="text-foreground">Tip:</b> {STUDIO_MODEL_HINT[s.key]}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="text-center text-sm text-muted-foreground pb-4" data-testid="help-footer-note">
          <FileDown className="h-4 w-4 inline mr-1.5 -mt-0.5" />
          Anything you make can be saved as a PDF or shared with a link — look for those buttons at the top of any page.
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
