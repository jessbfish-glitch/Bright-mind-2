/**
 * BrandBorderSparkles — a handful of tiny twinkling sparks scattered along
 * a parent's `.bm-brand-border` gradient line. Purely decorative/aria-hidden.
 * Pair with the `bm-brand-border` (or `bm-brand-border bm-brand-border-top`
 * for a top edge) class on a positioned parent (relative/sticky/etc).
 */
const POSITIONS = [6, 18, 32, 48, 64, 80, 94];

export function BrandBorderSparkles() {
  return (
    <span className="bm-brand-sparkles" aria-hidden="true">
      {POSITIONS.map((left, i) => (
        <span
          key={left}
          className="bm-brand-sparkle"
          style={{ left: `${left}%`, animationDelay: `${(i * 0.24).toFixed(2)}s` }}
        />
      ))}
    </span>
  );
}

export default BrandBorderSparkles;
