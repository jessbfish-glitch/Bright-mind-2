import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

/**
 * TarotCard
 * Reusable visual for a single tarot card (RWS public-domain imagery).
 *
 * Props:
 *  - card: { name, image_url, suit, arcana, number, upright, reversed }
 *  - reversed?: boolean (flips the image 180deg)
 *  - size?: 'sm' | 'md' | 'lg'
 *  - position?: optional position label (e.g. "Past")
 *  - dim?: when true, render dimmed (used as a placeholder before draw)
 *  - onClick?: optional click handler
 *  - testid?: optional data-testid override
 */
export default function TarotCard({
  card,
  reversed = false,
  size = 'md',
  position = null,
  dim = false,
  onClick,
  testid,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeCls = {
    sm: 'w-20 sm:w-24',
    md: 'w-32 sm:w-36',
    lg: 'w-44 sm:w-52',
  }[size] || 'w-32 sm:w-36';

  const labelSize = {
    sm: 'text-[10px]',
    md: 'text-xs',
    lg: 'text-sm',
  }[size] || 'text-xs';

  const ImgFallback = (
    <div className="w-full aspect-[5/8.7] rounded-md bg-gradient-to-br from-[hsl(var(--gold))]/15 via-background to-[hsl(var(--pop-red))]/10 border-2 border-[hsl(var(--gold))]/40 flex items-center justify-center p-2">
      <div className="text-center">
        <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground">{card?.arcana || 'card'}</div>
        <div className="font-display text-sm font-semibold mt-1 leading-tight">{card?.name || '?'}</div>
        {card?.suit && (
          <div className="text-[10px] uppercase tracking-wider mt-1 text-[hsl(var(--pop-red))]">{card.suit}</div>
        )}
      </div>
    </div>
  );

  const inner = (
    <div
      className={cn(
        'group flex flex-col items-center text-center',
        sizeCls,
        dim && 'opacity-50',
        onClick && 'cursor-pointer hover:-translate-y-0.5 transition-transform'
      )}
      data-testid={testid || (card?.id ? `tarot-card-${card.id}` : 'tarot-card')}
      data-reversed={reversed ? 'true' : 'false'}
      onClick={onClick}
    >
      {position && (
        <div className={cn(
          'mb-1.5 uppercase tracking-[0.18em] text-muted-foreground font-medium',
          labelSize
        )}>
          {position}
        </div>
      )}
      <div className="relative w-full rounded-md overflow-hidden border-2 border-[hsl(var(--gold))]/50 shadow-md bg-card">
        {card?.image_url && !imgFailed ? (
          <img loading="lazy" decoding="async"
            src={card.image_url}
            alt={card.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={cn(
              'block w-full aspect-[5/8.7] object-cover transition-transform duration-300',
              reversed && 'rotate-180'
            )}
          />
        ) : (
          ImgFallback
        )}
        {reversed && (
          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-[hsl(var(--pop-red))] text-white text-[9px] uppercase tracking-wider font-bold">
            Reversed
          </span>
        )}
      </div>
      <div className={cn('mt-1.5 font-display font-semibold leading-tight px-1', labelSize)}>
        {card?.name || '—'}
      </div>
    </div>
  );

  // Keywords tooltip
  if (card?.upright?.length) {
    const kws = reversed ? (card.reversed || []) : (card.upright || []);
    return (
      <TooltipProvider delayDuration={250}>
        <Tooltip>
          <TooltipTrigger asChild>
            {inner}
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[200px]">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              {reversed ? 'Reversed keywords' : 'Upright keywords'}
            </div>
            <div className="text-xs leading-snug">{kws.join(' · ')}</div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  return inner;
}
