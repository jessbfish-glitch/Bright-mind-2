/**
 * WorkshopHome — guided DIY / woodworking studio.
 *
 * Project description form -> seeds a structured prompt (build plan, cut
 * list, simple diagram, safety checklist, and a permanent structural
 * disclaimer) into a normal chat conversation, same "no new backend"
 * pattern as Shopping/AnimalKingdom/Financial.
 *
 * The safety/structural disclaimer is shown as its own permanent banner on
 * this page (not just requested from the model) so it is never missing
 * regardless of what the AI returns.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Hammer, Loader2, Sparkles, AlertTriangle, Ruler, ImageIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import Workshop3DPreview from '@/components/Workshop3DPreview';
import { ConvAPI } from '@/lib/api';

export const DISCLAIMER_TEXT = 'This is hobby-level guidance only, not a certified engineering plan. For anything load-bearing, outdoor, structural, or weight-rated (decks, stairs, shelving holding more than roughly 50 lb, anything a person will stand or sit on), consult a licensed structural engineer or your local building department before building. Always follow your tool manufacturers\u2019 safety instructions and wear appropriate PPE (eye protection, hearing protection, a dust mask, and push sticks/blocks around blades).';

const EXAMPLE_PROJECTS = [
  { id: 'shelf', title: 'Floating wall shelf', body: 'A 24" floating wall shelf for a living room.' },
  { id: 'planter', title: 'Raised garden bed', body: 'A 4ft x 8ft cedar raised garden bed for vegetables.' },
  { id: 'stool', title: 'Kids\u2019 step stool', body: 'A sturdy step stool for a 5-year-old to reach the sink.' },
  { id: 'bench', title: 'Outdoor bench', body: 'A 5ft outdoor porch bench, minimal power tools.' },
];

const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

function buildPrompt({ description, skill, dimensions, tools, material }) {
  const lines = [];
  lines.push(`Project: ${description.trim()}`);
  if (dimensions.trim()) lines.push(`Target dimensions: ${dimensions.trim()}`);
  if (material.trim()) lines.push(`Preferred material: ${material.trim()}`);
  if (skill) lines.push(`My skill level: ${skill}`);
  if (tools.trim()) lines.push(`Tools I have available: ${tools.trim()}`);
  lines.push('');
  lines.push('Give me a full guided build plan, formatted in markdown, with these sections in this exact order every time:');
  lines.push(`1. Start your reply with this exact safety & structural disclaimer verbatim, in bold, as the very first line before anything else: "${DISCLAIMER_TEXT}"`);
  lines.push('2. ## Project overview — a short summary of what we\u2019re building and the finished result.');
  lines.push('3. ## Tools & materials — a bullet list of every tool and material needed.');
  lines.push('4. ## Cut list — a markdown table with columns: Part | Qty | Dimensions | Material | Notes.');
  lines.push('5. ## Simple diagram — a labeled text/ASCII layout showing how the pieces fit together.');
  lines.push('6. ## Build steps — numbered, grouped into logical phases (e.g. Cutting, Assembly, Finishing).');
  lines.push('7. ## Safety checklist — a checkbox list ("- [ ] item") of PPE and hazards specific to this project and the tools involved.');
  lines.push('8. ## Finishing & care — optional finishing notes and how to maintain the piece.');
  lines.push('');
  lines.push('End your reply by explicitly inviting me to keep refining right here in this same chat — for example, inviting me to adjust dimensions, swap materials, change the skill level, or simplify any step, and that you\u2019ll update the plan accordingly.');
  return lines.join('\n');
}

function buildImagePrompt({ description, dimensions, material }) {
  const parts = [`A clean, realistic reference image of: ${description.trim()}`];
  if (material.trim()) parts.push(`made of ${material.trim()}`);
  if (dimensions.trim()) parts.push(`sized approximately ${dimensions.trim()}`);
  parts.push('simple product-style reference photo, neutral studio background, well lit, no people, no text overlays');
  return parts.join(', ');
}

export default function WorkshopHome() {
  const nav = useNavigate();
  const [description, setDescription] = useState('');
  const [skill, setSkill] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [material, setMaterial] = useState('');
  const [tools, setTools] = useState('');
  const [withImage, setWithImage] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('');
  const [preview3d, setPreview3d] = useState(null); // { imageUrl, convId }

  const start = async (desc) => {
    const text = (desc ?? description).trim();
    if (!text) { toast.error('Describe your project first'); return; }
    setBusy(true);
    try {
      const title = `Workshop: ${text.slice(0, 50)}`;
      const { data: conv } = await ConvAPI.create(title, 'chat');

      let generatedImageUrl = null;
      if (withImage) {
        setBusyLabel('Generating a reference image\u2026');
        try {
          const imagePrompt = buildImagePrompt({ description: text, dimensions, material });
          const { data } = await ConvAPI.imageGen(conv.id, imagePrompt, 'gemini');
          generatedImageUrl = data?.assistant?.attachments?.[0]?.data_uri || null;
        } catch {
          // Non-fatal — the build plan is the core value; a failed reference
          // image should never block it.
          toast.error('Could not generate a reference image — continuing with your build plan.');
        }
      }

      const prompt = buildPrompt({
        description: text, skill, dimensions, material, tools,
      });
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode: 'chat', genre: null, prompt }));

      if (generatedImageUrl) {
        // Pause here so the user can play with the new 3D preview before
        // moving on to the full build plan — the seeded prompt above will
        // still auto-send the moment they land on the chat.
        setBusy(false);
        setBusyLabel('');
        setPreview3d({ imageUrl: generatedImageUrl, convId: conv.id });
        return;
      }

      setBusyLabel('Writing your build plan\u2026');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start your build plan');
    } finally {
      setBusy(false);
      setBusyLabel('');
    }
  };

  return (
    <ThemedStudioShell slug="workshop" backTo="/" backLabel="Studios" testId="workshop-home">
      {/* Permanent safety & structural disclaimer — always visible, independent of model output */}
      <Alert className="mt-4" variant="default" data-testid="workshop-disclaimer-banner">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Safety &amp; structural disclaimer</AlertTitle>
        <AlertDescription data-testid="workshop-disclaimer-text">{DISCLAIMER_TEXT}</AlertDescription>
      </Alert>

      <Card className="mt-4 magical-card" data-testid="workshop-intake-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Hammer className="h-4 w-4" /> Describe your project
          </CardTitle>
          <CardDescription>Tell me what you want to build — I&apos;ll turn it into a full build plan, cut list, and safety checklist.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="workshop-description">Project description</Label>
            <Textarea
              id="workshop-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. A floating wall shelf, about 24 inches wide, for a small living room…"
              className="min-h-[88px]"
              data-testid="workshop-description-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="workshop-skill">Skill level (optional)</Label>
              <Select value={skill} onValueChange={setSkill}>
                <SelectTrigger id="workshop-skill" data-testid="workshop-skill-select">
                  <SelectValue placeholder="Pick your comfort level" />
                </SelectTrigger>
                <SelectContent>
                  {SKILL_LEVELS.map((s) => (
                    <SelectItem key={s} value={s} data-testid={`workshop-skill-${s.toLowerCase()}`}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workshop-dimensions">Target dimensions (optional)</Label>
              <div className="relative">
                <Ruler className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="workshop-dimensions"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  placeholder="e.g. 24in wide x 10in deep"
                  className="pl-9"
                  data-testid="workshop-dimensions-input"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="workshop-material">Preferred material (optional)</Label>
              <Input
                id="workshop-material"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. pine, plywood, cedar"
                data-testid="workshop-material-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workshop-tools">Tools you have (optional)</Label>
              <Input
                id="workshop-tools"
                value={tools}
                onChange={(e) => setTools(e.target.value)}
                placeholder="e.g. circular saw, drill, no table saw"
                data-testid="workshop-tools-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="workshop-with-image" className="cursor-pointer">Also generate a reference image</Label>
                <p className="text-xs text-muted-foreground">A visual preview alongside your text cut-diagram.</p>
              </div>
            </div>
            <Switch
              id="workshop-with-image"
              checked={withImage}
              onCheckedChange={setWithImage}
              data-testid="workshop-with-image-toggle"
            />
          </div>

          <Button
            disabled={busy || !description.trim()}
            onClick={() => start()}
            className="w-full magical-btn"
            data-testid="workshop-generate-btn"
          >
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {busy ? (busyLabel || 'Working\u2026') : 'Generate my build plan'}
          </Button>
        </CardContent>
      </Card>

      <div className="mt-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Or start from an example</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {EXAMPLE_PROJECTS.map((p) => (
            <Card key={p.id} className="magical-card" data-testid={`workshop-example-${p.id}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{p.title}</CardTitle>
                <CardDescription className="text-sm">{p.body}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => { setDescription(p.body); start(p.body); }}
                  className="w-full"
                  data-testid={`workshop-example-start-${p.id}`}
                >
                  {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                  Start this build
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Phase 1 of the interactive-3D roadmap: the generated reference image,
          projected onto a plane you can click-drag to rotate / zoom / pan. */}
      <Dialog open={!!preview3d} onOpenChange={(v) => { if (!v) setPreview3d(null); }}>
        <DialogContent className="max-w-lg w-[94vw]" data-testid="workshop-3d-dialog">
          <DialogHeader>
            <DialogTitle className="font-display">Your reference, in 3D</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground -mt-2 mb-1">
            Drag to rotate, scroll to zoom, right-click/two-finger drag to pan.
          </p>
          {preview3d && <Workshop3DPreview imageUrl={preview3d.imageUrl} className="h-72 w-full" />}
          <DialogFooter>
            <Button
              onClick={() => { const id = preview3d?.convId; setPreview3d(null); if (id) nav(`/c/${id}`); }}
              className="w-full gap-1.5"
              data-testid="workshop-3d-continue-btn"
            >
              Continue to my build plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ThemedStudioShell>
  );
}
