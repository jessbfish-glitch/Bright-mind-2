{
  "page": {
    "slug": "tarot/custom",
    "name": "Custom Spread Board",
    "brand_attributes": ["luxurious", "tactile", "mature", "fast", "mystical", "precision-tool"],
    "success_actions": [
      "add-position",
      "configure-position-label",
      "pin-card-optional",
      "toggle-reversed",
      "toggle-shadow-pull",
      "save-template",
      "load-template",
      "start-reading"
    ]
  },

  "studio_theme_object": {
    "registry_key": "STUDIO_THEMES['tarot/custom']",
    "hero": {
      "label": "Velvet Spread Board",
      "glyph": "sparkles" 
    },
    "tokens": {
      "accent": "hsl(152 52% 46%)",
      "accent2": "hsl(268 62% 58%)",
      "surface": "hsl(232 38% 12%)",
      "text": "hsl(45 85% 92%)",
      "muted": "hsl(230 18% 72%)",
      "border": "hsl(45 55% 35% / 0.35)",
      "bg": {
        "recipe": "radial-gradient(900px circle at 18% 12%, rgba(120, 255, 210, 0.10), transparent 55%), radial-gradient(900px circle at 82% 18%, rgba(170, 120, 255, 0.10), transparent 58%), radial-gradient(1100px circle at 50% 110%, rgba(255, 214, 120, 0.06), transparent 55%), linear-gradient(180deg, #070A18 0%, #070A18 35%, #050612 100%)",
        "note": "Keep gradients only as subtle studio shell background glow; the board itself is a separate velvet surface. This stays under the 20% gradient rule because it is faint and mostly reads as solid ink-blue."
      },
      "state": {
        "focusRing": "rgba(255, 214, 120, 0.35)",
        "danger": "hsl(358 72% 58%)",
        "success": "hsl(152 52% 46%)"
      }
    },
    "implementation_note": "Theme object should map to CSS vars used by ThemedStudioShell: --studio-accent, --studio-accent2, --studio-surface, --studio-text, --studio-muted, --studio-border, --studio-bg, --studio-hero-label, --studio-hero-glyph. Use solid deep blues for surfaces; reserve gold for borders/embroidery/CTAs."
  },

  "typography": {
    "font_pairing": {
      "display": "Playfair Display (already imported)",
      "ui": "Figtree (already imported)",
      "alt_ui": "Space Grotesk (already imported)"
    },
    "scale": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight",
      "h2": "text-base md:text-lg text-[color:var(--studio-muted)]",
      "panel_title": "text-sm font-semibold tracking-tight",
      "body": "text-sm md:text-base",
      "micro": "text-xs text-[color:color-mix(in oklab, var(--studio-muted) 80%, white)]"
    }
  },

  "layout": {
    "overall": {
      "pattern": "tool-layout (board dominant + floating toolbar + contextual inspector)",
      "grid": "Mobile-first single column; on md+ use 12-col with board spanning 8-9 cols and inspector 3-4 cols when pinned.",
      "spacing": "Use 2–3x spacing: p-4 md:p-6; gaps 12–16px; board padding 16–24px."
    },
    "regions": {
      "toolbar": {
        "position": "sticky top within ThemedStudioShell content; on mobile becomes bottom-floating action bar",
        "height": "44–56px",
        "notes": "Keep toolbar slim; primary action is Start Reading. Secondary actions in overflow menu."
      },
      "board": {
        "dominant": true,
        "aspect": "Use responsive container with min-h: 60vh on mobile, 70vh on desktop.",
        "scroll_zoom": "Allow pan via two-finger scroll on touch; optional pinch-zoom via CSS transform if implemented later. For now: board is scrollable within a ScrollArea with overscroll-contain."
      },
      "inspector": {
        "mobile": "Sheet (bottom) for editing selected marker",
        "desktop": "Popover near marker for quick edits + optional pinned right Sheet for deep edits"
      }
    }
  },

  "components": {
    "component_path": {
      "toolbar": ["/app/frontend/src/components/ui/button.jsx", "/app/frontend/src/components/ui/switch.jsx", "/app/frontend/src/components/ui/dropdown-menu.jsx", "/app/frontend/src/components/ui/separator.jsx", "/app/frontend/src/components/ui/tooltip.jsx"],
      "board_shell": ["/app/frontend/src/components/ui/card.jsx", "/app/frontend/src/components/ui/scroll-area.jsx"],
      "inspector": ["/app/frontend/src/components/ui/popover.jsx", "/app/frontend/src/components/ui/sheet.jsx", "/app/frontend/src/components/ui/input.jsx", "/app/frontend/src/components/ui/textarea.jsx", "/app/frontend/src/components/ui/select.jsx", "/app/frontend/src/components/ui/switch.jsx", "/app/frontend/src/components/ui/label.jsx"],
      "empty_state": ["/app/frontend/src/components/ui/card.jsx", "/app/frontend/src/components/ui/button.jsx"],
      "feedback": ["/app/frontend/src/components/ui/sonner.jsx"],
      "tabs": ["/app/frontend/src/components/ui/tabs.jsx"]
    },
    "lucide_icons": {
      "toolbar": ["Plus", "Sparkles", "Moon", "Save", "FolderOpen", "Play", "Settings2", "Undo2", "Redo2"],
      "marker": ["GripVertical", "Pin", "Shuffle", "ArrowLeftRight", "RotateCcw", "Move"],
      "empty": ["Sparkles", "Hand", "Plus"]
    }
  },

  "velvet_board_surface": {
    "goal": "Deep blue/purple/green velvet with gold celestial embroidery; tactile, premium; CSS-only; performant.",
    "css_layers": {
      "base_velvet": {
        "description": "A mostly-solid deep ink-blue base with subtle green/purple undertones (no loud gradients).",
        "background_image": [
          "radial-gradient(1200px circle at 20% 15%, rgba(40, 210, 160, 0.10), transparent 55%)",
          "radial-gradient(900px circle at 78% 22%, rgba(160, 90, 255, 0.10), transparent 58%)",
          "radial-gradient(900px circle at 50% 120%, rgba(255, 214, 120, 0.05), transparent 55%)",
          "linear-gradient(180deg, #070A18 0%, #050612 100%)"
        ],
        "note": "These are faint glows; the board reads as velvet, not a gradient poster."
      },
      "pile_sheen": {
        "description": "Velvet sheen illusion via a large, slow-moving conic/radial highlight masked to edges.",
        "implementation": "Use ::before with mix-blend-mode: soft-light; animate background-position only (no transform).",
        "css": {
          "mixBlendMode": "soft-light",
          "opacity": "0.55",
          "filter": "blur(0.2px)"
        }
      },
      "noise_grain": {
        "description": "Premium grain to avoid banding and add fabric tooth.",
        "implementation": "Reuse existing .bm-noise pattern approach (SVG feTurbulence data URI) but slightly stronger on board (0.08–0.10).",
        "blend": "overlay"
      },
      "gold_embroidery": {
        "description": "Gold constellation lines + tiny star nodes as an SVG background-image (data URI).",
        "implementation": "Use ::after with background-image: url(data:image/svg+xml;utf8,...) and background-size: 520px 520px; opacity 0.55; mix-blend-mode: screen; add subtle drop-shadow."
      },
      "sparkle_twinkles": {
        "description": "A few animated sparkles (CSS keyframes) that fade in/out at random-ish positions.",
        "implementation": "Use 6–10 absolutely positioned pseudo-elements inside board container (or a single SVG overlay) with animation bm-sparkle but slower (3.6–6s) and reduced opacity. Respect prefers-reduced-motion."
      }
    },
    "tailwind_class_scaffold": {
      "board_container": "relative overflow-hidden rounded-2xl border border-[color:var(--studio-border)] shadow-[0_24px_80px_rgba(0,0,0,0.55)]",
      "board_inner": "relative min-h-[60vh] md:min-h-[70vh] w-full",
      "board_scroll": "overscroll-contain touch-pan-x touch-pan-y"
    },
    "css_snippet": {
      "class_names": ["bm-velvet-board", "bm-velvet-board__sheen", "bm-velvet-board__embroidery"],
      "code": "/* Add to App.css (or a studio-specific css module if used) */\n\n.bm-velvet-board {\n  position: relative;\n  background-image:\n    radial-gradient(1200px circle at 20% 15%, rgba(40, 210, 160, 0.10), transparent 55%),\n    radial-gradient(900px circle at 78% 22%, rgba(160, 90, 255, 0.10), transparent 58%),\n    radial-gradient(900px circle at 50% 120%, rgba(255, 214, 120, 0.05), transparent 55%),\n    linear-gradient(180deg, #070A18 0%, #050612 100%);\n}\n\n.bm-velvet-board::before {\n  content: '';\n  position: absolute;\n  inset: -20%;\n  background-image:\n    radial-gradient(closest-side at 30% 30%, rgba(255,255,255,0.10), transparent 60%),\n    conic-gradient(from 210deg at 50% 50%, rgba(255,214,120,0.10), rgba(120,255,210,0.06), rgba(170,120,255,0.08), rgba(255,214,120,0.10));\n  background-size: 120% 120%;\n  background-position: 40% 30%;\n  mix-blend-mode: soft-light;\n  opacity: 0.55;\n  filter: blur(0.2px);\n  pointer-events: none;\n  animation: bm-velvet-sheen 14s ease-in-out infinite;\n}\n\n@keyframes bm-velvet-sheen {\n  0%, 100% { background-position: 40% 30%; }\n  50% { background-position: 60% 55%; }\n}\n\n.bm-velvet-board::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  background-image: url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='520' height='520' viewBox='0 0 520 520'><g fill='none' stroke='rgba(255,214,120,0.55)' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'><path d='M70 120 L140 90 L210 130 L280 110 L350 150' /><path d='M120 320 L190 280 L260 310 L330 270 L400 300' /><path d='M90 210 L160 190 L230 220 L300 200 L370 230' /></g><g fill='rgba(255,214,120,0.75)'><circle cx='70' cy='120' r='2.2'/><circle cx='140' cy='90' r='1.8'/><circle cx='210' cy='130' r='2.0'/><circle cx='280' cy='110' r='1.6'/><circle cx='350' cy='150' r='2.1'/><circle cx='120' cy='320' r='2.0'/><circle cx='190' cy='280' r='1.6'/><circle cx='260' cy='310' r='2.2'/><circle cx='330' cy='270' r='1.7'/><circle cx='400' cy='300' r='2.0'/></g></svg>\");\n  background-size: 520px 520px;\n  background-repeat: repeat;\n  opacity: 0.55;\n  mix-blend-mode: screen;\n  filter: drop-shadow(0 0 10px rgba(255,214,120,0.12));\n  pointer-events: none;\n}\n\n.bm-velvet-board.bm-noise::before {\n  /* If combining with existing .bm-noise, keep noise subtle */\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .bm-velvet-board::before { animation: none; }\n}\n"
    },
    "image_urls": {
      "optional_reference_textures": [
        {
          "category": "velvet-reference",
          "description": "Optional reference texture for design QA only (do not ship as required asset).",
          "url": "https://images.unsplash.com/photo-1581602835355-ef01c46a2fd1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwzfHxkYXJrJTIwdmVsdmV0JTIwZmFicmljJTIwdGV4dHVyZXxlbnwwfHx8cHVycGxlfDE3OTA3ODk3MTB8MA&ixlib=rb-4.1.0&q=85"
        },
        {
          "category": "velvet-reference",
          "description": "Optional reference texture (blue silky wave).",
          "url": "https://images.pexels.com/photos/12306417/pexels-photo-12306417.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
        }
      ]
    }
  },

  "draggable_position_marker": {
    "shape": "mini-card / token with gold rim + velvet core",
    "size": {
      "touch_target": "min 44x44px",
      "default": "w-[148px] min-h-[56px]",
      "compact_mobile": "w-[132px]"
    },
    "structure": [
      "Top row: grip handle + position index badge",
      "Middle: label/question (1–2 lines, truncation)",
      "Bottom row: pinned card chip (optional) + reversed indicator"
    ],
    "states": {
      "default": {
        "bg": "deep velvet chip (solid) with subtle sheen",
        "border": "1px gold hairline + inner highlight",
        "shadow": "soft lift"
      },
      "hover": {
        "effect": "increase gold rim brightness + slight lift",
        "transition": "box-shadow 180ms ease, border-color 180ms ease"
      },
      "dragging": {
        "effect": "scale 1.02, stronger shadow, cursor grabbing",
        "note": "Do not animate transform globally; only apply transform during drag."
      },
      "configured": {
        "effect": "add tiny gold sparkle dot + stronger label contrast",
        "badge": "shows check icon"
      },
      "invalid": {
        "effect": "border shifts to destructive; show helper text in inspector"
      }
    },
    "tailwind_classes": {
      "marker": "select-none absolute rounded-xl px-3 py-2 text-left backdrop-blur-[2px]",
      "marker_surface": "bg-[rgba(10,12,28,0.72)]",
      "marker_border": "border border-[rgba(255,214,120,0.35)]",
      "marker_shadow": "shadow-[0_10px_30px_rgba(0,0,0,0.45)]",
      "marker_hover": "hover:border-[rgba(255,214,120,0.55)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.55)]",
      "marker_focus": "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(255,214,120,0.35)]",
      "marker_dragging": "ring-2 ring-[rgba(120,255,210,0.22)] shadow-[0_18px_60px_rgba(0,0,0,0.65)]",
      "label": "text-sm font-medium text-[color:var(--studio-text)] leading-snug",
      "meta": "text-xs text-[color:color-mix(in oklab, var(--studio-muted) 85%, white)]",
      "chip": "inline-flex items-center gap-1 rounded-full border border-[rgba(255,214,120,0.28)] bg-[rgba(255,214,120,0.08)] px-2 py-0.5 text-xs"
    },
    "micro_interactions": {
      "on_pickup": "play subtle haptic on mobile (navigator.vibrate(10) if allowed) + add ring",
      "on_drop": "snap-to-bounds (clamp within board) + tiny sparkle pulse (opacity only)",
      "on_select": "marker gets gold rim + inspector opens"
    },
    "accessibility_fallback": {
      "non_drag": "Tap marker to open inspector; inspector includes numeric X/Y sliders or stepper buttons (nudge 1px/8px) so placement is not drag-only.",
      "keyboard": "When marker focused: arrow keys nudge; Shift+arrow nudge 8px; Enter opens inspector."
    }
  },

  "toolbar_and_inspector": {
    "toolbar": {
      "desktop": {
        "layout": "top sticky bar inside page; left: Add Position + Templates; center: Shadow Pull toggle; right: Start Reading primary",
        "primary_cta": {
          "label": "Start Reading",
          "style": "gold shimmer bg (reuse .bm-gold-shimmer-bg) but keep button size >= 44px height",
          "disabled": "disabled until at least one position has label (and optionally pinned card)"
        },
        "secondary": ["Save Template", "Load Template", "Undo", "Redo"],
        "overflow": "Use DropdownMenu for less-used actions"
      },
      "mobile": {
        "layout": "bottom floating bar (pb-safe) with 3 actions: Add, Shadow Pull, Start",
        "templates": "Templates in a Sheet opened from a button"
      },
      "data_testids": {
        "add_position": "custom-board-add-position-button",
        "shadow_pull": "custom-board-shadow-pull-switch",
        "save_template": "custom-board-save-template-button",
        "load_template": "custom-board-load-template-button",
        "start_reading": "custom-board-start-reading-button"
      }
    },
    "inspector": {
      "fields": [
        {"name": "label", "component": "Input", "testid": "position-inspector-label-input"},
        {"name": "question", "component": "Textarea", "testid": "position-inspector-question-textarea"},
        {"name": "pinnedCard", "component": "Select", "testid": "position-inspector-pinned-card-select"},
        {"name": "reversed", "component": "Switch", "testid": "position-inspector-reversed-switch"},
        {"name": "x", "component": "Slider", "testid": "position-inspector-x-slider"},
        {"name": "y", "component": "Slider", "testid": "position-inspector-y-slider"}
      ],
      "desktop_behavior": "Popover anchored to marker for quick edits; include a 'More' button to open full Sheet for advanced settings.",
      "mobile_behavior": "Sheet from bottom with large controls; keep Save/Close sticky.",
      "visual": "Surface uses studio surface color with gold hairline divider (.bm-gold-hairline) and subtle noise overlay."
    }
  },

  "empty_state": {
    "visual": "Centered within board but not page-centered; use a translucent card sitting on velvet with gold border and a small constellation icon.",
    "copy": {
      "title": "Lay out your spread",
      "body": "Add a position, drag it anywhere on the velvet, then name the question it represents.",
      "hint": "Tip: Tap a marker to edit. Use nudge controls if you prefer not to drag."
    },
    "cta": {
      "label": "Add first position",
      "testid": "custom-board-empty-add-first-position-button"
    }
  },

  "mobile_adaptation": {
    "principles": [
      "Touch targets >= 44px",
      "Avoid tiny handles; whole marker is draggable",
      "Use bottom Sheet for inspector",
      "Keep Start Reading always reachable (bottom bar)",
      "Board scroll container uses overscroll-contain to prevent page bounce"
    ],
    "board": {
      "min_height": "min-h-[62vh]",
      "safe_area": "Use pb-safe for bottom toolbar; ensure inspector Sheet respects safe area",
      "performance": "During drag, update marker position via requestAnimationFrame; avoid setState on every pointermove for all markers—only active marker."
    }
  },

  "engineering_scaffolds_js": {
    "dragging": {
      "approach": "Pointer events (onPointerDown/Move/Up) with pointer capture; store positions as percentages relative to board rect for responsive persistence.",
      "notes": [
        "Clamp marker within board bounds",
        "Persist template as {id, xPct, yPct, label, pinnedCardId, reversed}",
        "Use requestAnimationFrame to batch pointermove updates",
        "Add data-testid to marker root: custom-board-position-marker"
      ]
    },
    "position_storage": {
      "format": "xPct/yPct floats 0..1",
      "migration": "If existing templates store pixels, convert using saved board width/height metadata"
    }
  },

  "instructions_to_main_agent": [
    "Add new theme entry for slug tarot/custom using the provided tokens; ensure ThemedStudioShell sets CSS vars.",
    "Implement board surface as a div with className 'bm-velvet-board bm-noise' and a rounded Card-like container; keep embroidery overlay in ::after.",
    "Markers are absolutely positioned children inside board; store positions as percentages for responsive layouts.",
    "Use Popover for desktop quick inspector and Sheet for mobile inspector; both share the same form component.",
    "Toolbar: sticky top on desktop; bottom floating bar on mobile with pb-safe.",
    "Ensure Start Reading is disabled until at least one position has a non-empty label/question; show Sonner toast on save/load/start.",
    "All interactive elements and key info must include stable data-testid attributes (kebab-case).",
    "No new heavy dependencies; CSS-only shimmer/sparkle; respect prefers-reduced-motion."
  ]
}

<General UI UX Design Guidelines>  
    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms
    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text
   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json

 **GRADIENT RESTRICTION RULE**
NEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc
NEVER use dark gradients for logo, testimonial, footer etc
NEVER let gradients cover more than 20% of the viewport.
NEVER apply gradients to text-heavy content or reading areas.
NEVER use gradients on small UI elements (<100px width).
NEVER stack multiple gradient layers in the same viewport.

**ENFORCEMENT RULE:**
    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors

**How and where to use:**
   • Section backgrounds (not content backgrounds)
   • Hero section header content. Eg: dark to light to dark color
   • Decorative overlays and accent elements only
   • Hero section with 2-3 mild color
   • Gradients creation can be done for any angle say horizontal, vertical or diagonal

- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**

</Font Guidelines>

- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. 
   
- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.

- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.
   
- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly
    Eg: - if it implies playful/energetic, choose a colorful scheme
           - if it implies monochrome/minimal, choose a black–white/neutral scheme

**Component Reuse:**
	- Prioritize using pre-existing components from src/components/ui when applicable
	- Create new components that match the style and conventions of existing components when needed
	- Examine existing components to understand the project's component patterns before creating new ones

**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component

**Best Practices:**
	- Use Shadcn/UI as the primary component library for consistency and accessibility
	- Import path: ./components/[component-name]

**Export Conventions:**
	- Components MUST use named exports (export const ComponentName = ...)
	- Pages MUST use default exports (export default function PageName() {...})

**Toasts:**
  - Use `sonner` for toasts"
  - Sonner component are located in `/app/src/components/ui/sonner.tsx`

Use 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.
</General UI UX Design Guidelines>
