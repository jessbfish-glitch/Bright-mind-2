/**
 * PhotoMakeupDiagram — shows the user's OWN uploaded front photo with
 * tappable pins placed at the AI-estimated REAL locations of each makeup
 * placement tip (brows/eyes/cheeks/lips/jaw), instead of a generic
 * illustration. This is personal by design — it's always the user's own
 * photo, never a third party's, and can be deleted at any time without
 * losing the rest of the Deep Report (see the "Remove photo" action).
 */
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

function Pin({ marker, accent, index }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-2 flex items-center justify-center text-[10px] font-semibold shadow-md transition-transform hover:scale-110 focus-visible:scale-110"
          style={{ top: `${marker.y}%`, left: `${marker.x}%`, background: `${accent}cc`, borderColor: '#fff', color: '#fff' }}
          aria-label={`${marker.label} tip`}
          data-testid={`photo-diagram-pin-${index}`}
        >
          +
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[240px] text-xs space-y-1" data-testid={`photo-diagram-pin-content-${index}`}>
        <p className="text-[11px] uppercase tracking-wider font-medium" style={{ color: accent }}>{marker.label}</p>
        <p>{marker.tip}</p>
      </PopoverContent>
    </Popover>
  );
}

export default function PhotoMakeupDiagram({ photoDataUri, markers = [], accent = 'var(--studio-accent)' }) {
  if (!photoDataUri) return null;
  return (
    <div className="relative mx-auto max-w-xs rounded-xl overflow-hidden border" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid="photo-makeup-diagram">
      <img src={photoDataUri} alt="Your photo with makeup placement pins" className="w-full h-auto block" />
      {markers.map((m, i) => (
        <Pin key={`${m.label}-${i}`} marker={m} accent={accent} index={i} />
      ))}
    </div>
  );
}
