/**
 * ToneReferenceChip — a small generic stock-photo thumbnail shown next to a
 * color-profile swatch (skin/eyes) or hairstyle idea (texture), giving a
 * concrete "here's what that general tone/texture commonly looks like"
 * visual anchor. Always a generic stock photo, never the user's own photo
 * and never a real named person — purely illustrative.
 */
export default function ToneReferenceChip({ reference, testId }) {
  if (!reference) return null;
  return (
    <div className="flex items-center gap-2" data-testid={testId}>
      <img
        src={reference.url}
        alt={reference.caption}
        className="h-9 w-9 rounded-lg object-cover border shrink-0"
        style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
        loading="lazy"
      />
      <p className="text-[11px] text-muted-foreground leading-tight">{reference.caption}</p>
    </div>
  );
}
