import { useRef } from 'react';
import { MODES } from '@/lib/modes';
import {
  ChevronLeft, ChevronRight, Shuffle, History, Library, ClipboardList, Users, Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

/**
 * Big, color-coded mode pills in a horizontal scroller — each mode
 * is visibly distinct (its own color + icon) so the user can tell at
 * a glance which "studio" they're in.
 */
export default function ModeSwitcher({
  mode, onChangeMode,
  allowedModes = null,
  lockedStudioLabel = '',
  storyGenre, onChangeStoryGenre,
  imageProvider, onChangeImageProvider,
  onPromptShuffle,
  enabledFeatures,
  onOpenLibrary,
  onOpenHistory,
  onOpenBrief,
  onOpenCast,
  castCount = 0,
}) {
  const scrollRef = useRef(null);

  // Map feature flag → mode key. Chat is always shown.
  const isModeEnabled = (key) => {
    if (!enabledFeatures) return true;
    const map = {
      chat: true,
      journal: enabledFeatures.journal,
      story: enabledFeatures.story,
      analyze: enabledFeatures.analyze,
      ad: enabledFeatures.ad,
      music_video: enabledFeatures.music_video,
      vision: enabledFeatures.vision,
      pdf: enabledFeatures.pdf,
      image: enabledFeatures.image_gen,
      // Tarot has its own studio route — always enabled (no admin toggle yet).
      tarot: enabledFeatures.tarot !== false,
    };
    return map[key] !== false;
  };

  const featureVisibleModes = MODES.filter((m) => isModeEnabled(m.key));
  // Lock the pill bar to the active conversation's own studio (see ChatPage's
  // `allowedModes` comment) so a stray tap can never silently reroute a send
  // to the wrong endpoint (e.g. Analyze/Vision instead of Imagine).
  const visibleModes = allowedModes
    ? featureVisibleModes.filter((m) => allowedModes.includes(m.key))
    : featureVisibleModes;
  const isLocked = !!allowedModes && visibleModes.length < featureVisibleModes.length;
  const promptable = ['journal', 'story', 'ad', 'music_video'].includes(mode);

  const scrollBy = (dx) => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: dx, behavior: 'smooth' });
  };

  return (
    <div className="border-b border-border bg-background/85 backdrop-blur">
      <div className="relative">
        {/* Scroll fade edges */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-background to-transparent z-10 hidden sm:block" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent z-10 hidden sm:block" />
        {/* Mobile scroll arrows */}
        <button
          aria-label="Scroll left"
          onClick={() => scrollBy(-200)}
          className="hidden md:inline-flex absolute left-0 top-1/2 -translate-y-1/2 z-20 h-7 w-7 rounded-full bg-card border border-border items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          aria-label="Scroll right"
          onClick={() => scrollBy(200)}
          className="hidden md:inline-flex absolute right-0 top-1/2 -translate-y-1/2 z-20 h-7 w-7 rounded-full bg-card border border-border items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex items-stretch gap-2 px-3 sm:px-10 py-2.5 overflow-x-auto bm-scroll"
          data-testid="mode-switcher"
        >
          {visibleModes.map((m) => {
            const Icon = m.icon;
            const isActive = mode === m.key;
            return (
              <button
                key={m.key}
                onClick={() => onChangeMode(m.key)}
                className={`group relative shrink-0 inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-medium border transition-all duration-150 ${
                  isActive ? m.cls.active : `bg-card ${m.cls.idle}`
                }`}
                data-testid={`mode-tab-${m.key}`}
                title={m.short}
                aria-pressed={isActive}
              >
                <Icon className="h-4 w-4" />
                <span>{m.label}</span>
                {isActive && (
                  <span className="hidden lg:inline text-[11px] opacity-80 font-normal ml-0.5">
                    · {m.short}
                  </span>
                )}
              </button>
            );
          })}

          {/* Contextual extras to the right */}
          <div className="ml-auto hidden sm:flex items-center gap-2 shrink-0 pl-4 border-l border-border">
            {(mode === 'ad' || mode === 'music_video') && onOpenBrief && (
              <Button
                variant="outline" size="sm"
                onClick={onOpenBrief}
                className="rounded-xl gap-1.5 h-9 text-xs border-[hsl(var(--pop-red))]/45 hover:bg-[hsl(var(--pop-red))]/10 text-[hsl(var(--pop-red))]"
                data-testid="mode-brief-button"
                title="Open structured brief form"
              >
                <ClipboardList className="h-3 w-3" /> Brief
              </Button>
            )}
            {mode === 'story' && onOpenCast && (
              <Button
                variant="outline" size="sm"
                onClick={onOpenCast}
                className="rounded-xl gap-1.5 h-9 text-xs border-[hsl(var(--pop-red))]/45 hover:bg-[hsl(var(--pop-red))]/10 text-[hsl(var(--pop-red))]"
                data-testid="mode-cast-button"
                title="Manage characters and relationships"
              >
                <Users className="h-3 w-3" /> Cast
                {castCount > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-[hsl(var(--pop-red))] text-white text-[10px] font-bold h-4 min-w-[1rem] px-1">
                    {castCount}
                  </span>
                )}
              </Button>
            )}
            {promptable && (
              <Button
                variant="outline" size="sm"
                onClick={onPromptShuffle}
                className="rounded-xl gap-1.5 h-9 text-xs border-[hsl(var(--gold))]/40 hover:bg-[hsl(var(--gold))]/10"
                data-testid="mode-prompt-shuffle"
              >
                <Shuffle className="h-3 w-3" /> Get a prompt
              </Button>
            )}
            {onOpenLibrary && (
              <Button
                variant="outline" size="sm"
                onClick={onOpenLibrary}
                className="rounded-xl gap-1.5 h-9 text-xs border-border hover:bg-secondary"
                data-testid="mode-library-button"
                title="Browse the full prompt library"
              >
                <Library className="h-3 w-3" /> Library
              </Button>
            )}
            {onOpenHistory && (
              <Button
                variant="outline" size="sm"
                onClick={onOpenHistory}
                className="rounded-xl gap-1.5 h-9 text-xs border-border hover:bg-secondary"
                data-testid="mode-history-button"
                title={`See past ${(mode || 'chat')} conversations`}
              >
                <History className="h-3 w-3" /> History
              </Button>
            )}
            {mode === 'story' && (
              <div className="flex items-center gap-1 rounded-xl bg-secondary p-1" data-testid="story-genre-toggle">
                <button
                  onClick={() => onChangeStoryGenre('fiction')}
                  className={`px-2.5 py-1 text-xs rounded-lg ${storyGenre === 'fiction' ? 'bg-card shadow-sm text-[hsl(var(--pop-red))]' : 'text-muted-foreground'}`}
                  data-testid="story-genre-fiction"
                >Fiction</button>
                <button
                  onClick={() => onChangeStoryGenre('memoir')}
                  className={`px-2.5 py-1 text-xs rounded-lg ${storyGenre === 'memoir' ? 'bg-card shadow-sm text-[hsl(var(--pop-red))]' : 'text-muted-foreground'}`}
                  data-testid="story-genre-memoir"
                >Memoir</button>
                <button
                  onClick={() => onChangeStoryGenre('article')}
                  className={`px-2.5 py-1 text-xs rounded-lg ${storyGenre === 'article' ? 'bg-card shadow-sm text-[hsl(var(--pop-red))]' : 'text-muted-foreground'}`}
                  data-testid="story-genre-article"
                >Article</button>
              </div>
            )}
            {mode === 'image' && (
              <Select value={imageProvider} onValueChange={onChangeImageProvider}>
                <SelectTrigger className="h-9 rounded-xl w-[170px] text-xs" data-testid="image-provider-picker">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai" disabled data-testid="image-provider-openai-option">OpenAI gpt-image-1 (down)</SelectItem>
                  <SelectItem value="gemini">Gemini Nano Banana</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>

      {/* On mobile, contextual extras get their own row below the pills */}
      {(promptable || mode === 'image') && (
        <div className="sm:hidden flex items-center gap-2 px-3 pb-2 flex-wrap">
          {promptable && (
            <Button
              variant="outline" size="sm"
              onClick={onPromptShuffle}
              className="rounded-xl gap-1.5 h-9 text-xs border-[hsl(var(--gold))]/40 hover:bg-[hsl(var(--gold))]/10"
              data-testid="mode-prompt-shuffle-mobile"
            >
              <Shuffle className="h-3 w-3" /> Get a prompt
            </Button>
          )}
          {mode === 'story' && (
            <div className="flex items-center gap-1 rounded-xl bg-secondary p-1">
              <button
                onClick={() => onChangeStoryGenre('fiction')}
                className={`px-2.5 py-1 text-xs rounded-lg ${storyGenre === 'fiction' ? 'bg-card shadow-sm text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-muted-foreground'}`}
                data-testid="story-genre-fiction-mobile"
              >Fiction</button>
              <button
                onClick={() => onChangeStoryGenre('memoir')}
                className={`px-2.5 py-1 text-xs rounded-lg ${storyGenre === 'memoir' ? 'bg-card shadow-sm text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-muted-foreground'}`}
                data-testid="story-genre-memoir-mobile"
              >Memoir</button>
              <button
                onClick={() => onChangeStoryGenre('article')}
                className={`px-2.5 py-1 text-xs rounded-lg ${storyGenre === 'article' ? 'bg-card shadow-sm text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-muted-foreground'}`}
                data-testid="story-genre-article-mobile"
              >Article</button>
            </div>
          )}
          {mode === 'image' && (
            <Select value={imageProvider} onValueChange={onChangeImageProvider}>
              <SelectTrigger className="h-9 rounded-xl text-xs" data-testid="image-provider-picker-mobile">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai" disabled data-testid="image-provider-openai-option-mobile">OpenAI gpt-image-1 (down)</SelectItem>
                <SelectItem value="gemini">Gemini Nano Banana</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {isLocked && (
        <div
          className="px-3 sm:px-10 pb-2 text-[11px] text-muted-foreground flex items-center gap-1"
          data-testid="mode-switcher-locked-hint"
        >
          <Lock className="h-3 w-3 shrink-0" />
          <span>
            This conversation belongs to {lockedStudioLabel || 'its studio'} — start a new one from
            Studios to use other tools.
          </span>
        </div>
      )}
    </div>
  );
}
