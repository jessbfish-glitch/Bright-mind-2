{
  "brand": {
    "product_name": "BrightMind — The Living AI Hub",
    "design_personality": [
      "warm-premium (gold/navy heritage)",
      "emotionally intelligent (mood-adaptive)",
      "spatial depth (layered surfaces + hairlines)",
      "alive-but-not-distracting (slow breathing + glints)",
      "editorial clarity (Playfair headings + clean sans body)"
    ],
    "success_actions": [
      "User quickly chooses a studio from the hub",
      "User stays in flow during chat (composer always readable)",
      "Mood shift is noticeable but never jarring",
      "Wayfinding works without per-studio colors (icon + label + grouping)",
      "Settings/memory rail feels integrated (same tokens + motion)"
    ]
  },

  "component_path": {
    "shadcn_primary": "/app/frontend/src/components/ui",
    "use_components": [
      "button.jsx",
      "card.jsx",
      "badge.jsx",
      "tabs.jsx",
      "sheet.jsx",
      "drawer.jsx",
      "scroll-area.jsx",
      "separator.jsx",
      "tooltip.jsx",
      "dropdown-menu.jsx",
      "dialog.jsx",
      "command.jsx",
      "input.jsx",
      "textarea.jsx",
      "switch.jsx",
      "select.jsx",
      "progress.jsx",
      "skeleton.jsx",
      "sonner.jsx",
      "calendar.jsx"
    ],
    "notes": "Project uses .jsx (not .tsx). Keep component APIs intact (ThemedStudioShell, Composer, MessageBubble). Apply redesign via tokens + class utilities + wrappers."
  },

  "design_tokens": {
    "token_strategy": {
      "layers": [
        "primitives (raw HSL values)",
        "semantic tokens (intent-based: background/surface/text/border/accent)",
        "component tokens (optional overrides for chat bubbles, studio tiles)"
      ],
      "implementation_rule": "Components must reference semantic tokens only (e.g., bg-[hsl(var(--background))]). Mood engine swaps semantic tokens via [data-mood] attribute on <html> or <body>."
    },

    "mood_engine": {
      "enum": ["neutral", "joyful", "calm", "melancholy", "tense"],
      "backend_contract": {
        "classifier_output": "one of the enum strings above",
        "cadence": "run once per AI reply; do not stream mood changes mid-token",
        "debounce": "if mood changes within 20s, keep previous mood unless new mood repeats twice (prevents flicker)"
      },
      "transition_spec": {
        "principle": "slow cross-fade of tokens; never instant",
        "duration_ms": 3200,
        "easing": "cubic-bezier(0.2, 0.7, 0.2, 1)",
        "properties": [
          "background-color",
          "color",
          "border-color",
          "box-shadow",
          "fill",
          "stroke"
        ],
        "css_rule": "Do NOT use transition: all. Apply transitions only to the above properties on key containers (app shell, cards, nav, chat surfaces).",
        "reduced_motion": "If prefers-reduced-motion: reduce, set duration to 0ms and disable breathing/glints."
      },
      "how_to_apply": {
        "dom": "Set <html data-mood=\"neutral\"> and keep existing .dark class for dark mode. Mood changes update data-mood only.",
        "tailwind_usage": "Prefer semantic tokens already wired to Tailwind via hsl(var(--token)).",
        "mood_indicator": "Always show a small Mood Chip in top bar (icon + label). Do not rely on color alone; include text label."
      }
    },

    "semantic_tokens": {
      "base_tokens": {
        "--background": "app background",
        "--foreground": "primary text",
        "--card": "surface",
        "--card-foreground": "surface text",
        "--popover": "menus",
        "--popover-foreground": "menu text",
        "--muted": "subtle surface",
        "--muted-foreground": "secondary text",
        "--border": "hairlines",
        "--input": "input border",
        "--ring": "focus ring",
        "--primary": "primary action",
        "--primary-foreground": "text on primary",
        "--accent": "hover surface",
        "--accent-foreground": "text on accent",
        "--destructive": "danger",
        "--destructive-foreground": "text on danger"
      },
      "additional_app_tokens": {
        "--bm-accent": "mood accent used for glints, chips, highlights (maps to gold family but shifts hue subtly)",
        "--bm-accent-2": "secondary accent for subtle radial glows",
        "--bm-surface-2": "raised surface (panels, rails)",
        "--bm-shadow": "shadow color (HSL with alpha)",
        "--bm-glow": "glow color (HSL with alpha)",
        "--bm-chat-user": "user bubble bg",
        "--bm-chat-ai": "ai bubble bg",
        "--bm-chat-border": "bubble border"
      }
    },

    "mood_palettes_hsl": {
      "notes": [
        "All values are HSL triplets (H S% L%).",
        "Gold/navy heritage preserved: accent stays in warm-gold family but hue drifts per mood.",
        "Gradients are restricted; use mostly solids + small radial tints (<20% viewport)."
      ],

      "light": {
        "neutral": {
          "--background": "38 35% 98%",
          "--foreground": "222 22% 12%",
          "--card": "0 0% 100%",
          "--card-foreground": "222 22% 12%",
          "--bm-surface-2": "36 30% 96%",
          "--muted": "36 22% 95%",
          "--muted-foreground": "222 10% 42%",
          "--border": "35 18% 88%",
          "--input": "35 18% 86%",
          "--primary": "43 78% 50%",
          "--primary-foreground": "222 22% 12%",
          "--ring": "43 78% 50%",
          "--accent": "36 26% 93%",
          "--accent-foreground": "222 22% 12%",
          "--bm-accent": "45 92% 60%",
          "--bm-accent-2": "185 45% 40%",
          "--bm-shadow": "222 20% 10%",
          "--bm-glow": "45 92% 60%",
          "--bm-chat-user": "43 70% 92%",
          "--bm-chat-ai": "0 0% 100%",
          "--bm-chat-border": "35 18% 88%"
        },

        "joyful": {
          "--background": "34 55% 97%",
          "--foreground": "222 22% 12%",
          "--card": "0 0% 100%",
          "--card-foreground": "222 22% 12%",
          "--bm-surface-2": "33 45% 95%",
          "--muted": "33 35% 94%",
          "--muted-foreground": "222 10% 42%",
          "--border": "32 22% 86%",
          "--input": "32 22% 84%",
          "--primary": "41 92% 52%",
          "--primary-foreground": "222 22% 12%",
          "--ring": "41 92% 52%",
          "--accent": "33 40% 92%",
          "--accent-foreground": "222 22% 12%",
          "--bm-accent": "41 96% 58%",
          "--bm-accent-2": "165 55% 38%",
          "--bm-shadow": "222 20% 10%",
          "--bm-glow": "41 96% 58%",
          "--bm-chat-user": "41 85% 92%",
          "--bm-chat-ai": "0 0% 100%",
          "--bm-chat-border": "32 22% 86%"
        },

        "calm": {
          "--background": "200 35% 97%",
          "--foreground": "222 22% 12%",
          "--card": "0 0% 100%",
          "--card-foreground": "222 22% 12%",
          "--bm-surface-2": "198 28% 95%",
          "--muted": "198 22% 94%",
          "--muted-foreground": "222 10% 42%",
          "--border": "200 18% 86%",
          "--input": "200 18% 84%",
          "--primary": "44 78% 50%",
          "--primary-foreground": "222 22% 12%",
          "--ring": "44 78% 50%",
          "--accent": "198 24% 92%",
          "--accent-foreground": "222 22% 12%",
          "--bm-accent": "44 88% 58%",
          "--bm-accent-2": "190 55% 36%",
          "--bm-shadow": "222 20% 10%",
          "--bm-glow": "190 55% 36%",
          "--bm-chat-user": "44 70% 92%",
          "--bm-chat-ai": "0 0% 100%",
          "--bm-chat-border": "200 18% 86%"
        },

        "melancholy": {
          "--background": "220 22% 96%",
          "--foreground": "224 28% 14%",
          "--card": "0 0% 100%",
          "--card-foreground": "224 28% 14%",
          "--bm-surface-2": "220 18% 94%",
          "--muted": "220 14% 93%",
          "--muted-foreground": "224 10% 44%",
          "--border": "220 14% 86%",
          "--input": "220 14% 84%",
          "--primary": "42 70% 48%",
          "--primary-foreground": "224 28% 14%",
          "--ring": "42 70% 48%",
          "--accent": "220 16% 92%",
          "--accent-foreground": "224 28% 14%",
          "--bm-accent": "42 78% 56%",
          "--bm-accent-2": "215 35% 42%",
          "--bm-shadow": "224 22% 12%",
          "--bm-glow": "215 35% 42%",
          "--bm-chat-user": "42 55% 92%",
          "--bm-chat-ai": "0 0% 100%",
          "--bm-chat-border": "220 14% 86%"
        },

        "tense": {
          "--background": "28 45% 96%",
          "--foreground": "222 22% 12%",
          "--card": "0 0% 100%",
          "--card-foreground": "222 22% 12%",
          "--bm-surface-2": "28 35% 94%",
          "--muted": "28 28% 93%",
          "--muted-foreground": "222 10% 42%",
          "--border": "28 18% 85%",
          "--input": "28 18% 83%",
          "--primary": "40 92% 50%",
          "--primary-foreground": "222 22% 12%",
          "--ring": "40 92% 50%",
          "--accent": "28 30% 91%",
          "--accent-foreground": "222 22% 12%",
          "--bm-accent": "40 96% 56%",
          "--bm-accent-2": "358 68% 42%",
          "--bm-shadow": "222 20% 10%",
          "--bm-glow": "40 96% 56%",
          "--bm-chat-user": "40 80% 92%",
          "--bm-chat-ai": "0 0% 100%",
          "--bm-chat-border": "28 18% 85%"
        }
      },

      "dark": {
        "neutral": {
          "--background": "225 22% 6%",
          "--foreground": "40 20% 96%",
          "--card": "225 18% 9%",
          "--card-foreground": "40 20% 96%",
          "--bm-surface-2": "225 16% 11%",
          "--muted": "225 14% 13%",
          "--muted-foreground": "40 10% 70%",
          "--border": "225 14% 18%",
          "--input": "225 14% 18%",
          "--primary": "45 92% 60%",
          "--primary-foreground": "225 22% 6%",
          "--ring": "45 92% 60%",
          "--accent": "225 14% 15%",
          "--accent-foreground": "40 20% 96%",
          "--bm-accent": "45 100% 70%",
          "--bm-accent-2": "185 55% 48%",
          "--bm-shadow": "225 30% 2%",
          "--bm-glow": "45 100% 70%",
          "--bm-chat-user": "45 35% 16%",
          "--bm-chat-ai": "225 18% 10%",
          "--bm-chat-border": "225 14% 18%"
        },

        "joyful": {
          "--background": "228 22% 6%",
          "--foreground": "40 20% 96%",
          "--card": "228 18% 9%",
          "--card-foreground": "40 20% 96%",
          "--bm-surface-2": "228 16% 11%",
          "--muted": "228 14% 13%",
          "--muted-foreground": "40 10% 70%",
          "--border": "228 14% 18%",
          "--input": "228 14% 18%",
          "--primary": "43 100% 66%",
          "--primary-foreground": "228 22% 6%",
          "--ring": "43 100% 66%",
          "--accent": "228 14% 15%",
          "--accent-foreground": "40 20% 96%",
          "--bm-accent": "43 100% 72%",
          "--bm-accent-2": "165 55% 48%",
          "--bm-shadow": "228 30% 2%",
          "--bm-glow": "43 100% 72%",
          "--bm-chat-user": "43 40% 16%",
          "--bm-chat-ai": "228 18% 10%",
          "--bm-chat-border": "228 14% 18%"
        },

        "calm": {
          "--background": "220 26% 6%",
          "--foreground": "40 20% 96%",
          "--card": "220 20% 9%",
          "--card-foreground": "40 20% 96%",
          "--bm-surface-2": "220 18% 11%",
          "--muted": "220 16% 13%",
          "--muted-foreground": "40 10% 70%",
          "--border": "220 16% 18%",
          "--input": "220 16% 18%",
          "--primary": "45 92% 60%",
          "--primary-foreground": "220 26% 6%",
          "--ring": "45 92% 60%",
          "--accent": "220 16% 15%",
          "--accent-foreground": "40 20% 96%",
          "--bm-accent": "45 100% 70%",
          "--bm-accent-2": "190 55% 48%",
          "--bm-shadow": "220 30% 2%",
          "--bm-glow": "190 55% 48%",
          "--bm-chat-user": "45 35% 16%",
          "--bm-chat-ai": "220 20% 10%",
          "--bm-chat-border": "220 16% 18%"
        },

        "melancholy": {
          "--background": "230 28% 6%",
          "--foreground": "40 20% 96%",
          "--card": "230 22% 9%",
          "--card-foreground": "40 20% 96%",
          "--bm-surface-2": "230 20% 11%",
          "--muted": "230 18% 13%",
          "--muted-foreground": "40 10% 70%",
          "--border": "230 18% 18%",
          "--input": "230 18% 18%",
          "--primary": "44 85% 58%",
          "--primary-foreground": "230 28% 6%",
          "--ring": "44 85% 58%",
          "--accent": "230 18% 15%",
          "--accent-foreground": "40 20% 96%",
          "--bm-accent": "44 92% 66%",
          "--bm-accent-2": "215 35% 52%",
          "--bm-shadow": "230 30% 2%",
          "--bm-glow": "215 35% 52%",
          "--bm-chat-user": "44 30% 16%",
          "--bm-chat-ai": "230 22% 10%",
          "--bm-chat-border": "230 18% 18%"
        },

        "tense": {
          "--background": "226 22% 6%",
          "--foreground": "40 20% 96%",
          "--card": "226 18% 9%",
          "--card-foreground": "40 20% 96%",
          "--bm-surface-2": "226 16% 11%",
          "--muted": "226 14% 13%",
          "--muted-foreground": "40 10% 70%",
          "--border": "226 14% 18%",
          "--input": "226 14% 18%",
          "--primary": "43 100% 64%",
          "--primary-foreground": "226 22% 6%",
          "--ring": "43 100% 64%",
          "--accent": "226 14% 15%",
          "--accent-foreground": "40 20% 96%",
          "--bm-accent": "43 100% 70%",
          "--bm-accent-2": "358 72% 58%",
          "--bm-shadow": "226 30% 2%",
          "--bm-glow": "43 100% 70%",
          "--bm-chat-user": "43 40% 16%",
          "--bm-chat-ai": "226 18% 10%",
          "--bm-chat-border": "226 14% 18%"
        }
      }
    },

    "typography": {
      "font_pairing": {
        "display": "Playfair Display (already imported)",
        "body": "Figtree (already imported)",
        "alt_ui": "Space Grotesk (already imported)",
        "mono": "Source Code Pro (already imported)",
        "accessibility_toggle": "Atkinson Hyperlegible (already imported)"
      },
      "scale": {
        "h1": "text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight",
        "h2": "text-base md:text-lg text-muted-foreground",
        "section_title": "text-xl md:text-2xl font-semibold",
        "body": "text-sm md:text-base leading-relaxed",
        "small": "text-xs md:text-sm text-muted-foreground",
        "chip": "text-xs font-medium tracking-wide"
      },
      "usage_rules": [
        "Use Playfair only for: page titles, studio names, key empty-state headlines.",
        "Use Figtree for all body, chat messages, settings forms.",
        "Use Space Grotesk for UI labels that need punch: nav section headers, tile meta, button labels when short.",
        "Avoid all-caps paragraphs; reserve uppercase for tiny labels (chip/badge)."
      ]
    },

    "spacing_radius_shadow": {
      "spacing_system_px": [4, 8, 12, 16, 24, 32, 48, 64],
      "radii": {
        "--radius": "0.75rem (already in index.css)",
        "tile": "16px",
        "panel": "18px",
        "pill": "9999px"
      },
      "shadows": {
        "hairline": "ring-1 ring-border/60",
        "elev_1": "shadow-[0_10px_30px_hsl(var(--bm-shadow)/0.18)]",
        "elev_2": "shadow-[0_18px_60px_hsl(var(--bm-shadow)/0.22)]",
        "glow": "shadow-[0_0_0_1px_hsl(var(--bm-accent)/0.18),0_18px_60px_hsl(var(--bm-glow)/0.14)]"
      }
    },

    "motion": {
      "easings": {
        "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
        "standard": "cubic-bezier(0.2, 0.7, 0.2, 1)",
        "out": "cubic-bezier(0.16, 1, 0.3, 1)"
      },
      "durations_ms": {
        "hover": 420,
        "press": 120,
        "drawer": 260,
        "mood_shift": 3200,
        "breathing": 7000,
        "glint": 1100
      },
      "utility_classes_existing": [
        "bm-living-card (breathing)",
        "bm-gloss-sparkle (hover glint)"
      ],
      "rules": [
        "Breathing only on hub tiles + empty-state cards; pause on hover.",
        "Hover uses spring easing; press uses quick scale(0.98).",
        "Respect prefers-reduced-motion: disable breathing + glints + long transitions."
      ]
    }
  },

  "layout_and_grids": {
    "app_shell": {
      "max_width": "1280px content max for reading areas; allow full-bleed background glows behind",
      "structure": "Top bar (sticky) + main content + optional right rail (memory/settings) + mobile bottom safe-area padding",
      "background_treatment": "Use solid background token + small radial tints (bm-hero-glow) limited to hero/header zones (<20% viewport). Add bm-noise overlay on large panels only."
    },

    "bento_grid_studios_home": {
      "grid": {
        "mobile": "grid-cols-1 gap-4",
        "sm": "grid-cols-2 gap-4",
        "lg": "grid-cols-12 gap-5",
        "tile_spans": [
          "Primary Chat tile: lg:col-span-7 lg:row-span-2",
          "Daily Pulse / Mood tile: lg:col-span-5 lg:row-span-1",
          "Studios tiles: mix of lg:col-span-4/3/5 with row-span-1",
          "Library/Memory tile: lg:col-span-5",
          "Settings/Shortcuts tile: lg:col-span-7"
        ]
      },
      "tile_spec": {
        "base_classes": "bm-living-card bm-gloss-sparkle rounded-[16px] bg-card text-card-foreground ring-1 ring-border/60",
        "hover": "hover:-translate-y-0.5 hover:shadow-[0_18px_60px_hsl(var(--bm-shadow)/0.22)]",
        "active": "active:translate-y-0 active:scale-[0.99]",
        "focus": "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(var(--background))]",
        "glint": "Use ::after shimmer already defined in index.css; keep opacity low."
      }
    }
  },

  "navigation_and_wayfinding": {
    "problem": "Per-studio colors are retired; cannot rely on color alone.",
    "solution": {
      "studio_identity": [
        "Icon (lucide-react) per studio",
        "Short label + 1-line descriptor",
        "Optional category grouping chips (e.g., Reflect, Create, Analyze, Plan, Shop)",
        "Consistent tile layout + icon placement (top-left)"
      ],
      "top_bar": {
        "left": "Brand mark + current location breadcrumb (Breadcrumb component)",
        "center_optional": "Global Command palette trigger (Command component)",
        "right": "Mood Chip + Settings + Memory rail toggle",
        "mood_chip": "Badge variant with icon + text (e.g., 'Calm'). Must be readable in all moods; do not encode mood only by hue."
      },
      "command_palette": {
        "pattern": "Cmd/Ctrl+K opens Command; includes studios, recent chats, actions.",
        "data_testids": [
          "command-palette-open-button",
          "command-palette-input",
          "command-palette-item"
        ]
      }
    }
  },

  "page_level_guidance": {
    "studios_home": {
      "hero_header": {
        "layout": "Top header strip with bm-hero-glow + bm-noise (max ~18% viewport height).",
        "content": [
          "H1: 'Living AI Hub' (Playfair)",
          "H2: subtle line describing mood-adaptive companion",
          "Primary CTA: 'Continue chat'",
          "Secondary: 'Explore studios' scroll-to"
        ],
        "cta_classes": {
          "primary": "bg-primary text-primary-foreground rounded-xl px-4 py-2 shadow-[0_10px_30px_hsl(var(--bm-glow)/0.18)] transition-[background-color,box-shadow,color] duration-300",
          "secondary": "bg-transparent text-foreground ring-1 ring-border/70 rounded-xl px-4 py-2 hover:bg-accent transition-[background-color,border-color,color] duration-300"
        }
      },
      "tiles": {
        "studio_tile": {
          "structure": [
            "Icon + studio name (Playfair small)",
            "Descriptor (muted)",
            "Quick actions row (ghost buttons)",
            "Optional 'Pinned' badge"
          ],
          "data_testids": [
            "studio-tile",
            "studio-tile-open-button",
            "studio-tile-pin-button"
          ]
        }
      }
    },

    "main_chat_screen": {
      "layout": "Two-column on desktop: thread + right rail (memory/settings). On mobile: rail becomes Sheet/Drawer.",
      "thread": {
        "scroll": "Use ScrollArea for message thread; keep composer sticky with pb-safe.",
        "message_bubbles": {
          "ai": "bg-[hsl(var(--bm-chat-ai))] ring-1 ring-[hsl(var(--bm-chat-border))]",
          "user": "bg-[hsl(var(--bm-chat-user))] ring-1 ring-[hsl(var(--bm-chat-border))]",
          "meta": "timestamps in text-muted-foreground"
        },
        "empty_state": {
          "card": "Use Card with bm-living-card + subtle prompt suggestions carousel (Carousel component).",
          "suggestions": "3-5 prompt chips; clicking inserts into composer.",
          "data_testids": [
            "chat-empty-state",
            "chat-suggestion-chip",
            "message-thread"
          ]
        }
      },
      "composer": {
        "surface": "Raised panel (bg-card + ring-border) with bm-noise optional.",
        "micro_interactions": [
          "Send button glint on hover (bm-gloss-sparkle)",
          "On send: optional shockwave/sparkles already exist in App.css; keep subtle",
          "Typing: keep existing bm-typing pulse for magical inputs"
        ],
        "data_testids": [
          "chat-composer-textarea",
          "chat-composer-send-button",
          "chat-composer-attach-button",
          "chat-composer-mic-button"
        ]
      }
    },

    "primary_navigation_and_rails": {
      "topbar": {
        "style": "Sticky, translucent surface: bg-[hsl(var(--background)/0.75)] backdrop-blur supports; ring-1 ring-border/60.",
        "mood_chip": "Badge with icon + label; clicking opens a small Popover explaining mood + toggle reduced motion.",
        "data_testids": [
          "topbar",
          "mood-indicator-chip",
          "open-settings-button",
          "open-memory-rail-button"
        ]
      },
      "memory_rail": {
        "component": "Use existing slide-in panel; restyle with --bm-surface-2 and consistent shadows.",
        "width": "var(--rail-width)",
        "data_testids": [
          "memory-rail",
          "memory-rail-close-button"
        ]
      }
    },

    "studio_subpage_template": {
      "goal": "Unify all studios under one system without per-studio colors.",
      "template": {
        "header": "Studio title + descriptor + breadcrumb; optional 'Mode Tabs' (Tabs component).",
        "body": "Two-pane: left main tool, right context/help (Collapsible sections).",
        "surfaces": "Use bg-card and --bm-surface-2 for side panels; keep consistent ring-border hairlines.",
        "wayfinding": "Studio icon + category chip (Reflect/Create/Analyze/Plan/Shop) instead of unique accent color.",
        "data_testids": [
          "studio-shell",
          "studio-shell-title",
          "studio-shell-primary-action"
        ]
      }
    }
  },

  "images": {
    "image_urls": [
      {
        "category": "texture",
        "description": "Optional subtle gold paper texture for hero background overlay (use at 4–6% opacity, multiply/overlay blend).",
        "url": "https://images.unsplash.com/photo-1545873509-33e944ca7655?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MTJ8MHwxfHNlYXJjaHwxfHxwcmVtaXVtJTIwYWJzdHJhY3QlMjB3YXJtJTIwZ29sZCUyMHBhcGVyJTIwdGV4dHVyZSUyMGJhY2tncm91bmR8ZW58MHx8fHllbGxvd3wxNzkzNjQ0ODE4fDA&ixlib=rb-4.1.0&q=85"
      },
      {
        "category": "texture",
        "description": "Alternative fine metallic texture for occasional section separators (never behind long text).",
        "url": "https://images.unsplash.com/photo-1656055450593-5f9fc1e88b65?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MTJ8MHwxfHNlYXJjaHwzfHxwcmVtaXVtJTIwYWJzdHJhY3QlMjB3YXJtJTIwZ29sZCUyMHBhcGVyJTIwdGV4dHVyZSUyMGJhY2tncm91bmR8ZW58MHx8fHllbGxvd3wxNzkzNjQ0ODE4fDA&ixlib=rb-4.1.0&q=85"
      },
      {
        "category": "texture",
        "description": "Backup gold texture for hero-only usage; keep under 20% viewport coverage.",
        "url": "https://images.unsplash.com/photo-1656055450481-e47bc720e687?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MTJ8MHwxfHNlYXJjaHwyfHxwcmVtaXVtJTIwYWJzdHJhY3QlMjB3YXJtJTIwZ29sZCUyMHBhcGVyJTIwdGV4dHVyZSUyMGJhY2tncm91bmR8ZW58MHx8fHllbGxvd3wxNzkzNjQ0ODE4fDA&ixlib=rb-4.1.0&q=85"
      }
    ]
  },

  "instructions_to_main_agent": {
    "implementation_plan": [
      "1) Add mood attribute: set data-mood on <html> or <body> from app state (neutral default).",
      "2) In index.css, define [data-mood='X'] blocks for both light and .dark variants that override semantic tokens (background/card/border/primary/ring + bm-* tokens).",
      "3) Apply token transitions only on app shell containers (e.g., main wrapper, topbar, cards, chat thread surface). Avoid transition: all.",
      "4) Replace any per-studio accent usage for navigation/identity with icon + label + category chip. Keep studio accent only where it is truly content-specific (e.g., Tarot velvet board) but do not use it as navigation identity.",
      "5) Add Mood Chip in topbar with label + icon; clicking opens Popover with explanation and a 'Reduce motion' toggle.",
      "6) Ensure every interactive element and key info has data-testid (kebab-case).",
      "7) Keep gradients minimal: only hero/header backgrounds and large decorative overlays; never on reading surfaces."
    ],
    "libraries": {
      "recommended": [
        {
          "name": "framer-motion",
          "why": "Optional for ambient background blobs and smooth presence transitions in bento tiles/empty states.",
          "install": "npm i framer-motion",
          "usage": "Use motion.div for ambient glow layers; disable when prefers-reduced-motion."
        }
      ],
      "already_present": ["tailwind", "shadcn/ui", "sonner"]
    },
    "testing": {
      "data_testid_rule": "All buttons/inputs/links/menus and key info (mood label, empty state headline, error banners) must include data-testid.",
      "examples": [
        "data-testid='mood-indicator-chip'",
        "data-testid='studio-tile-open-button'",
        "data-testid='chat-composer-send-button'"
      ]
    }
  },

  "general_ui_ux_design_guidelines_appendix": "<General UI UX Design Guidelines>\n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
