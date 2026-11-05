{
  "brand": {
    "name": "BrightMind",
    "design_direction": "FINAL, CONFIRMED DIRECTION (supersedes any earlier light/cream-dominant pass below): a dark, jewel-toned (Amethyst/Emerald/Sapphire/Ruby/Topaz/Teal) cinematic canvas is the DOMINANT background everywhere — Hub + every studio + the full-screen Presence Layer. Crisp white/cream frosted-glass panels sit ON TOP of that dark canvas as the 'negative space' that holds actual content (text, inputs, controls), giving clean legibility without ever flattening the background to plain white. No browns/earth tones anywhere. Gradients are soft and interactive (cursor/press-reactive), never heavy or text-obscuring. The floating 3D liquid-chrome companion is the focal point of the UI, not a secondary widget.",
    "non_negotiables": [
      "Background canvas is DARK jewel-toned (deep amethyst/emerald/sapphire blend toward near-black), never a flat light/white page background.",
      "Content-bearing surfaces (cards, nav, modals, Presence Layer controls) are crisp white/cream frosted glass for legibility — this is the 'negative space', not the base canvas.",
      "No browns/autumnal/earthy tones anywhere (including borders/shadows).",
      "Jewel tones drive the background wash; white/cream glass is the accent/content layer on top of it.",
      "Frosted glass used selectively (nav, key cards, modals, Presence Layer), not every surface.",
      "Legibility is non-negotiable: enforce contrast rules and fallback to solid surfaces when needed.",
      "Structure/layout stays exactly as-is (Hub → Studio landing → Workspace; floating 3D companion; Presence Layer overlay)."
    ]
  },

  "design_tokens": {
    "css_custom_properties": {
      "notes": "Implement as CSS variables (HSL preferred to match existing shadcn token style). Keep typography as-is unless conflicts arise. Replace gold-centric tokens with cream + jewel system; keep gold only as a minor topaz highlight if desired.",
      "light_mode_root": {
        "--background": "36 60% 99%",
        "--foreground": "230 20% 12%",
        "--card": "36 60% 99%",
        "--card-foreground": "230 20% 12%",
        "--popover": "36 60% 99%",
        "--popover-foreground": "230 20% 12%",

        "--secondary": "36 35% 96%",
        "--secondary-foreground": "230 18% 16%",
        "--muted": "36 30% 95%",
        "--muted-foreground": "230 10% 42%",
        "--accent": "36 40% 94%",
        "--accent-foreground": "230 20% 12%",

        "--border": "230 18% 88%",
        "--input": "230 18% 86%",
        "--ring": "214 92% 56%",
        "--radius": "0.85rem",

        "--destructive": "346 84% 46%",
        "--destructive-foreground": "0 0% 100%",

        "--bm-cream-0": "36 60% 99%",
        "--bm-cream-1": "36 45% 97%",
        "--bm-cream-2": "34 35% 95%",
        "--bm-ink": "230 20% 12%",
        "--bm-ink-2": "230 16% 18%",
        "--bm-hairline": "230 18% 86%",

        "--bm-shadow-color": "230 30% 20%",
        "--bm-shadow-1": "0 10px 30px hsl(var(--bm-shadow-color) / 0.08)",
        "--bm-shadow-2": "0 18px 60px hsl(var(--bm-shadow-color) / 0.10)",

        "--bm-glass-bg": "rgba(255,255,255,0.62)",
        "--bm-glass-border": "rgba(20,25,40,0.10)",
        "--bm-glass-highlight": "rgba(255,255,255,0.75)",
        "--bm-glass-blur": "14px",
        "--bm-glass-sat": "1.35",

        "--bm-jewel-sapphire": "214 92% 56%",
        "--bm-jewel-emerald": "158 78% 34%",
        "--bm-jewel-amethyst": "270 78% 58%",
        "--bm-jewel-ruby": "346 84% 46%",
        "--bm-jewel-topaz": "38 92% 56%",
        "--bm-jewel-teal": "186 78% 40%",

        "--primary": "214 92% 56%",
        "--primary-foreground": "0 0% 100%",

        "--bm-focus-ring": "0 0 0 3px hsl(var(--bm-jewel-sapphire) / 0.22)",
        "--bm-focus-ring-strong": "0 0 0 4px hsl(var(--bm-jewel-sapphire) / 0.30)"
      },

      "dark_mode_policy": {
        "notes": "SUPERSEDED: the app's confirmed final direction is a dark jewel-toned background canvas everywhere (see brand.design_direction above), with white/cream glass panels for content. Do not revert the background canvas to flat light/cream — that was an earlier exploration the user explicitly rejected.",
        "recommended": "Background canvas: deep jewel-tint gradients toward near-black (see lib/studioEnvironments.js `wash()`). Content surfaces: white/cream frosted glass (bg-white/60-90 + backdrop-blur)."
      }
    },

    "hex_palette_reference": {
      "base": {
        "paper_white": "#FFFEFC",
        "cream": "#FBF6EE",
        "cream_2": "#F4EDE2",
        "ink": "#141A2A",
        "ink_muted": "#3B4257",
        "hairline": "#E6E8EF"
      },
      "jewels": {
        "sapphire": "#2563EB",
        "emerald": "#0F9D6A",
        "amethyst": "#8B5CF6",
        "ruby": "#E11D48",
        "topaz": "#F59E0B",
        "deep_teal": "#0EA5A4"
      },
      "usage_ratio": {
        "base_white_cream": "~70%",
        "glass_surfaces": "~20%",
        "jewel_accents": "~10%"
      }
    }
  },

  "background_system": {
    "global_canvas": {
      "goal": "One shared light canvas across Hub + all studios. Each studio gets a subtle jewel wash (behind content) for personality.",
      "treatment": [
        "Base: solid cream-white (no gradients on reading surfaces).",
        "Add 2–3 very soft blurred jewel blobs behind content (absolute, pointer-events-none).",
        "Add subtle noise overlay (2–4% opacity) to avoid flatness.",
        "Gradients must never exceed 20% of viewport as a strong visible element; keep them as faint ambient washes."
      ],
      "css_recipe": {
        "ambient_layer_class": "bm-ambient-canvas",
        "example": "position: relative; background: linear-gradient(180deg, #FFFEFC 0%, #FBF6EE 100%);",
        "noise_overlay": "Use existing .bm-noise pattern but reduce opacity to ~0.035 on light backgrounds."
      }
    },

    "studio_environment_mapping": {
      "notes": "Update lib/studioEnvironments.js values only (structure stays). Each studio defines: accent (primary jewel), accent2 (secondary jewel), wash gradients (very low alpha), and optional blob positions.",
      "studio_defaults": {
        "wash_opacity": "0.10–0.18 (radials), 0.06–0.10 (linears)",
        "text": "Always ink (#141A2A) on top of washes; never rely on wash for contrast.",
        "border": "Use hairline #E6E8EF or rgba(20,26,42,0.10)."
      },
      "studios": {
        "Hub": {
          "accent": "#2563EB",
          "accent2": "#0EA5A4",
          "background": "linear-gradient(180deg, #FFFEFC 0%, #FBF6EE 100%)",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(37,99,235,0.14), transparent 55%)",
            "radial-gradient(900px circle at 82% 18%, rgba(14,165,164,0.12), transparent 58%)",
            "radial-gradient(1000px circle at 50% 110%, rgba(139,92,246,0.08), transparent 60%)"
          ]
        },
        "Tarot": {
          "accent": "#8B5CF6",
          "accent2": "#2563EB",
          "wash": [
            "radial-gradient(900px circle at 20% 10%, rgba(139,92,246,0.14), transparent 56%)",
            "radial-gradient(900px circle at 85% 20%, rgba(37,99,235,0.10), transparent 58%)"
          ]
        },
        "FaceAnalysis": {
          "accent": "#0EA5A4",
          "accent2": "#2563EB",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(14,165,164,0.14), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(37,99,235,0.10), transparent 58%)"
          ]
        },
        "SkinStudio": {
          "accent": "#F59E0B",
          "accent2": "#E11D48",
          "wash": [
            "radial-gradient(900px circle at 20% 12%, rgba(245,158,11,0.12), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(225,29,72,0.08), transparent 58%)"
          ]
        },
        "WritingBookBuilder": {
          "accent": "#2563EB",
          "accent2": "#8B5CF6",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(37,99,235,0.12), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(139,92,246,0.10), transparent 58%)"
          ]
        },
        "Imagine": {
          "accent": "#8B5CF6",
          "accent2": "#0EA5A4",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(139,92,246,0.12), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(14,165,164,0.10), transparent 58%)"
          ]
        },
        "Analyze": {
          "accent": "#0EA5A4",
          "accent2": "#2563EB",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(14,165,164,0.12), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(37,99,235,0.10), transparent 58%)"
          ]
        },
        "Songwriting": {
          "accent": "#E11D48",
          "accent2": "#8B5CF6",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(225,29,72,0.10), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(139,92,246,0.10), transparent 58%)"
          ]
        },
        "Schedule": {
          "accent": "#2563EB",
          "accent2": "#0F9D6A",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(37,99,235,0.12), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(15,157,106,0.10), transparent 58%)"
          ]
        },
        "Financial": {
          "accent": "#0F9D6A",
          "accent2": "#2563EB",
          "wash": [
            "radial-gradient(900px circle at 18% 12%, rgba(15,157,106,0.12), transparent 56%)",
            "radial-gradient(900px circle at 82% 18%, rgba(37,99,235,0.08), transparent 58%)"
          ]
        }
      }
    }
  },

  "interactive_gradients": {
    "principle": "Gradients are ambient and reactive, not decorative wallpaper. They respond to user action via subtle cursor-following radial highlights and press ripples, while keeping text on solid/glass surfaces.",
    "triggers": [
      "pointermove: update CSS vars --bm-px/--bm-py (0–100%) on the StudioEnvironment root",
      "hover: increase wash opacity slightly on hovered card/panel",
      "press/tap: quick radial ripple (opacity only) behind the pressed element",
      "scroll: optional slow parallax drift of background blobs (transform only)"
    ],
    "implementation_scaffold_js": {
      "file_suggestion": "/app/frontend/src/lib/interactiveGradient.js",
      "notes": "JS (not TSX). Attach one listener at the environment root for perf. Respect prefers-reduced-motion.",
      "snippet": "export function attachInteractiveGradient(el) {\n  if (!el) return () => {};\n  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');\n  if (mq.matches) return () => {};\n\n  const onMove = (e) => {\n    const r = el.getBoundingClientRect();\n    const x = ((e.clientX - r.left) / r.width) * 100;\n    const y = ((e.clientY - r.top) / r.height) * 100;\n    el.style.setProperty('--bm-px', x.toFixed(2) + '%');\n    el.style.setProperty('--bm-py', y.toFixed(2) + '%');\n  };\n\n  el.addEventListener('pointermove', onMove, { passive: true });\n  return () => el.removeEventListener('pointermove', onMove);\n}\n"
    },
    "css_recipe": {
      "environment_overlay": "background-image: radial-gradient(700px circle at var(--bm-px, 50%) var(--bm-py, 20%), rgba(37,99,235,0.10), transparent 55%);",
      "card_hover_spotlight": "Use ::before with radial-gradient at var(--bm-px/--bm-py) but clamp opacity to <= 0.18."
    },
    "strength": {
      "default": "Very subtle (should feel like light moving across frosted glass).",
      "max_opacity": "<= 0.18 for ambient blobs; <= 0.22 for hover spotlight; <= 0.28 for press ripple (brief)."
    }
  },

  "glass_panel_recipe": {
    "when_to_use_glass": [
      "Top navigation / sticky header surfaces",
      "Studio cards on Hub (selected/hovered states)",
      "Modals/dialogs/sheets",
      "Presence Layer overlay container",
      "Companion bubble UI chrome (not the 3D object itself)"
    ],
    "when_not_to_use_glass": [
      "Long reading areas (markdown, chat transcripts) — use solid cream cards",
      "Dense tables — use solid white with hairline borders",
      "Nested surfaces (glass inside glass) — avoid stacking blur"
    ],
    "css": {
      "class_name": "bm-glass",
      "base": {
        "background": "var(--bm-glass-bg)",
        "backdrop_filter": "blur(var(--bm-glass-blur)) saturate(var(--bm-glass-sat))",
        "border": "1px solid var(--bm-glass-border)",
        "radius": "16px",
        "shadow": "0 12px 40px rgba(20,26,42,0.10)",
        "highlight": "inset 0 1px 0 var(--bm-glass-highlight)"
      },
      "hover": {
        "border": "rgba(37,99,235,0.22)",
        "shadow": "0 18px 60px rgba(20,26,42,0.12)",
        "transition": "border-color 180ms ease, box-shadow 220ms ease, background-color 220ms ease"
      }
    },
    "tailwind_equivalent": {
      "base": "rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/60 shadow-[0_12px_40px_rgba(20,26,42,0.10)] backdrop-blur-[14px] backdrop-saturate-[1.35]",
      "hover": "hover:border-[rgba(37,99,235,0.22)] hover:shadow-[0_18px_60px_rgba(20,26,42,0.12)]"
    }
  },

  "legibility_contrast_rules": {
    "global_rules": [
      "Default text color on light canvas: #141A2A (ink).",
      "Never place body text directly on a gradient wash; always on solid or glass surface.",
      "If a glass panel sits over a jewel wash and contrast drops, increase panel opacity (bg-white/70) or switch to solid card (#FFFEFC).",
      "Links use sapphire (#2563EB) with underline; hover darkens slightly (no glow-only affordance).",
      "Destructive actions use ruby (#E11D48) but keep backgrounds light; avoid red gradients."
    ],
    "component_specific": {
      "badges": "Use tinted backgrounds at 10–14% opacity with ink text; avoid white text on jewel fills except primary buttons.",
      "buttons_primary": "Primary buttons can be jewel solid fill (sapphire by default) with white text; ensure focus ring visible.",
      "chat_bubbles": "User bubble: cream (#FBF6EE) with hairline border; AI bubble: white (#FFFEFC) with subtle shadow; accents only in small left border or icon."
    },
    "wcag": {
      "target": "WCAG AA",
      "minimum_contrast": "4.5:1 for normal text, 3:1 for large text",
      "testing_note": "If any studio wash makes text harder to read, reduce wash opacity first; do not darken the whole UI."
    }
  },

  "typography": {
    "status": "Keep existing font imports unless changed later.",
    "current": {
      "display": "Playfair Display",
      "display_alt": "Space Grotesk",
      "body": "Figtree",
      "mono": "Source Code Pro",
      "accessibility_option": "Atkinson Hyperlegible"
    },
    "scale": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl",
      "h2": "text-base md:text-lg",
      "body": "text-sm md:text-base",
      "small": "text-xs"
    }
  },

  "components": {
    "component_path": {
      "primary": "/app/frontend/src/components/ui",
      "use_shadcn": [
        "button.jsx",
        "card.jsx",
        "badge.jsx",
        "tabs.jsx",
        "dialog.jsx",
        "sheet.jsx",
        "scroll-area.jsx",
        "tooltip.jsx",
        "sonner.jsx",
        "input.jsx",
        "textarea.jsx",
        "select.jsx",
        "calendar.jsx"
      ]
    },
    "glass_panel_component": {
      "notes": "Existing GlassPanel stays; update its styling to match bm-glass recipe and ensure it can switch between glass and solid variants.",
      "variants": [
        "glass (default for nav/modals)",
        "solid (for reading-heavy areas)",
        "glass-strong (Presence Layer only: bg-white/72 + blur 18px)"
      ]
    },
    "data_testid_policy": {
      "rule": "All interactive and key informational elements MUST include data-testid in kebab-case.",
      "examples": [
        "data-testid=\"studio-card-open-button\"",
        "data-testid=\"presence-layer-mic-button\"",
        "data-testid=\"workspace-primary-action-button\"",
        "data-testid=\"settings-save-button\"",
        "data-testid=\"chat-composer-textarea\""
      ]
    }
  },

  "motion_microinteractions": {
    "principles": [
      "Motion should feel like light moving through glass: subtle, slow, premium.",
      "Prefer opacity/transform animations; avoid layout thrash.",
      "Respect prefers-reduced-motion: disable cursor-follow glow and long pulses."
    ],
    "recommended": {
      "hover": "Cards lift 2px (translateY(-2px)) + shadow increases; border tint shifts toward studio accent.",
      "press": "scale(0.98) on buttons; optional 220ms ripple behind.",
      "presence_layer": "Fade + slight scale-in (0.98→1) with 240ms ease; background wash slowly drifts (10–14s)."
    }
  },

  "images": {
    "image_urls": [],
    "notes": "No new imagery required for this re-theme; focus is palette/background/glass. If later needed: use abstract soft gradient/noise textures only, not photos."
  },

  "libraries": {
    "optional": [
      {
        "name": "framer-motion",
        "why": "For subtle blob drift and Presence Layer entrance animations without manual keyframes.",
        "install": "npm i framer-motion",
        "usage": "Use motion.div for ambient blobs; keep transforms only."
      }
    ]
  },

  "instructions_to_main_agent": [
    "Update /app/frontend/src/index.css :root tokens to the cream + jewel system (remove brown/gold dominance).",
    "Update /app/frontend/src/App.css: deprecate gold shimmer usage for general text; keep shimmer only for rare highlights or replace with sapphire/teal subtle sheen. Ensure no brown/gold heavy visuals remain.",
    "Update StudioEnvironment color values in lib/studioEnvironments.js to use the provided studio wash mappings (light canvas + jewel wash).",
    "Update GlassPanel component styles to match bm-glass recipe and add solid variant for reading-heavy areas.",
    "Implement interactive gradient pointer-follow by attaching one pointermove listener to the StudioEnvironment root and exposing --bm-px/--bm-py CSS vars.",
    "Audit chat/tool UIs: ensure all text sits on solid or glass surfaces; reduce wash opacity if any legibility issues.",
    "Ensure every interactive element and key info element has data-testid (kebab-case)."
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
