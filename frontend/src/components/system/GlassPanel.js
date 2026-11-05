/**
 * GlassPanel — single source of truth for the "Crisp Cinematic Cream +
 * Jewel Tones" frosted-glass recipe (see design_guidelines.md
 * `glass_panel_recipe`): bg-white/60–72 + backdrop-blur-[14-18px] +
 * saturate boost + hairline border + soft shadow. Always dark ink
 * (#141A2A) typography regardless of what's behind it.
 */
import { forwardRef } from 'react';

const VARIANT_CLASSES = {
  // Default glass — nav, cards, modals, companion chrome.
  glass: 'bg-white/60 border border-[rgba(20,26,42,0.10)] shadow-[0_12px_40px_rgba(20,26,42,0.10)] backdrop-blur-[14px] backdrop-saturate-[1.35]',
  // Presence Layer only — a touch more opaque + more blur.
  'glass-strong': 'bg-white/[0.72] border border-[rgba(20,26,42,0.12)] shadow-[0_18px_60px_rgba(20,26,42,0.14)] backdrop-blur-[18px] backdrop-saturate-[1.35]',
  // Reading-heavy areas (markdown, transcripts, tables) — solid, no blur,
  // so long text never fights a translucent background for contrast.
  solid: 'bg-[#FFFEFC] border border-[#E6E8EF] shadow-[0_10px_30px_rgba(20,26,42,0.08)]',
};

export const GlassPanel = forwardRef(function GlassPanel(
  { as: Tag = 'div', variant = 'glass', rounded = 'rounded-2xl', className = '', style, children, ...rest },
  ref,
) {
  return (
    <Tag
      ref={ref}
      className={`${rounded} ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.glass} transition-[border-color,box-shadow] duration-200 ${className}`}
      style={{ color: '#141A2A', ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
});

export default GlassPanel;
