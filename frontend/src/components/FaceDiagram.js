/**
 * FaceDiagram — a purely generic, illustrative face outline (SVG) used to
 * show WHERE to apply makeup/styling actions. This is never a photo and
 * never tied to the user's actual face — it's a neutral placeholder face
 * so we can safely show "apply blush here" style callouts without any
 * legal risk (no real photos annotated, no real people referenced).
 *
 * Each marker is a small Popover-triggered pin positioned over the
 * relevant generic region (brows / eyes / cheeks / lips / jaw). Tapping a
 * pin reveals the plain-language tip text for that region.
 */
import {
  Popover, PopoverTrigger, PopoverContent,
} from '@/components/ui/popover';

const MARKERS = [
  { key: 'brows', label: 'Brows', top: '27%', left: '50%', dx: -1 },
  { key: 'eyes', label: 'Eyes', top: '38%', left: '50%', dx: -1 },
  { key: 'cheeks', label: 'Cheeks', top: '54%', left: '22%', dx: 1 },
  { key: 'lips', label: 'Lips', top: '72%', left: '50%', dx: -1 },
  { key: 'jaw', label: 'Jaw', top: '86%', left: '78%', dx: -1 },
];

function Pin({ marker, tip, accent }) {
  if (!tip) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-2 flex items-center justify-center text-[10px] font-semibold shadow-sm transition-transform hover:scale-110 focus-visible:scale-110"
          style={{ top: marker.top, left: marker.left, background: `${accent}22`, borderColor: accent, color: accent }}
          aria-label={`${marker.label} tip`}
          data-testid={`face-diagram-pin-${marker.key}`}
        >
          +
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[240px] text-xs space-y-1" data-testid={`face-diagram-pin-content-${marker.key}`}>
        <p className="text-[11px] uppercase tracking-wider font-medium" style={{ color: accent }}>{marker.label}</p>
        <p>{tip}</p>
      </PopoverContent>
    </Popover>
  );
}

export default function FaceDiagram({ markers = {}, accent = 'var(--studio-accent)' }) {
  return (
    <div className="relative mx-auto" style={{ width: 200, height: 260 }} data-testid="face-diagram">
      <svg viewBox="0 0 200 260" width="200" height="260" aria-hidden="true">
        {/* Generic, illustrative face outline — never a real photo/person */}
        <ellipse cx="100" cy="130" rx="68" ry="92" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
        {/* Ears */}
        <path d="M32 110 q-12 15 0 34" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
        <path d="M168 110 q12 15 0 34" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
        {/* Brows */}
        <path d="M62 94 q16 -10 32 0" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        <path d="M106 94 q16 -10 32 0" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        {/* Eyes */}
        <ellipse cx="76" cy="112" rx="10" ry="5" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
        <ellipse cx="124" cy="112" rx="10" ry="5" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
        {/* Nose */}
        <path d="M100 118 q-4 20 -8 26 q8 6 16 0" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
        {/* Lips */}
        <path d="M80 182 q20 10 40 0 q-20 16 -40 0" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
        {/* Jawline */}
        <path d="M45 160 q10 55 55 60 q45 -5 55 -60" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      </svg>
      {MARKERS.map((m) => (
        <Pin key={m.key} marker={m} tip={markers[m.key]} accent={accent} />
      ))}
    </div>
  );
}
