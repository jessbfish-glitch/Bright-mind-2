{
  "scope": {
    "do_not_redesign": [
      "Any existing studio pages",
      "ThemedStudioShell",
      "Personal Library Explorer UI",
      "Global palette/tokens in index.css"
    ],
    "new_surfaces_only": [
      "SubjectChat reusable bottom bar + expandable thread",
      "Reminders / Running Plans Log page"
    ],
    "implementation_note": "Project uses .js/.jsx (not .tsx). All examples below are JS/JSX."
  },
  "brand_alignment": {
    "visual_personality": [
      "Modern command-bar driven (Library-like)",
      "Deep teal/slate monochrome surfaces with gold hairlines",
      "Low-noise, scan-first (ADHD-friendly)",
      "Full-width bars (not boxed studio cards)"
    ],
    "reuse_existing_tokens": {
      "required": true,
      "tokens_source": [
        "/app/frontend/src/index.css",
        "Existing Personal Library styling",
        "Per-studio accent via --studio-accent when embedded inside ThemedStudioShell"
      ],
      "allowed_accents": "Gold is default outside studios; inside studios, read accent from CSS var --studio-accent (already set by ThemedStudioShell)."
    }
  },
  "design_tokens_and_css_vars": {
    "rule": "Do NOT introduce a new palette. Only define component-scoped CSS variables that alias existing tokens.",
    "component_scoped_vars": {
      "SubjectChat": {
        "--sc-accent": "var(--studio-accent, hsl(var(--gold)))",
        "--sc-accent-2": "var(--studio-accent2, hsl(var(--gold-bright)))",
        "--sc-surface": "hsl(var(--background))",
        "--sc-surface-elev": "hsl(var(--card))",
        "--sc-border": "hsl(var(--border))",
        "--sc-fg": "hsl(var(--foreground))",
        "--sc-muted": "hsl(var(--muted-foreground))"
      },
      "RemindersPage": {
        "--rp-accent": "hsl(var(--gold))",
        "--rp-surface": "hsl(var(--background))",
        "--rp-surface-elev": "hsl(var(--card))",
        "--rp-border": "hsl(var(--border))",
        "--rp-fg": "hsl(var(--foreground))",
        "--rp-muted": "hsl(var(--muted-foreground))"
      }
    },
    "recommended_tailwind_usage": {
      "surfaces": [
        "bg-background text-foreground",
        "bg-card text-card-foreground",
        "border-border"
      ],
      "gold_hairline": "Use existing .bm-gold-hairline for subtle dividers (1px).",
      "noise": "Use existing .bm-noise pseudo-layer only on large bars/panels (not on dense reading areas)."
    }
  },
  "typography": {
    "fonts": {
      "already_imported": [
        "Figtree (body)",
        "Playfair Display (display)",
        "Space Grotesk (UI headings)",
        "Atkinson Hyperlegible (dyslexia mode)",
        "Source Code Pro (mono)"
      ],
      "usage": {
        "command_bars": "Space Grotesk for labels/section titles (via .font-display-alt or Tailwind font classes if configured).",
        "body": "Figtree for all list/table text.",
        "focus_card_title": "Playfair Display for the single ‘Do this next’ title only (keeps it special without adding noise)."
      }
    },
    "size_hierarchy": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl (rare; Reminders page should usually not need H1)",
      "h2": "text-base md:text-lg",
      "body": "text-sm md:text-base",
      "small": "text-xs text-muted-foreground",
      "table": "text-sm with tabular-nums for dates/durations"
    },
    "adhd_readability_rules": [
      "Prefer sentence-case labels.",
      "Avoid dense paragraphs; use short lines + bullets.",
      "Use consistent alignment (left) and stable column widths.",
      "Use Atkinson Hyperlegible automatically when .font-dyslexia is present (already supported globally)."
    ]
  },
  "layout_and_grid": {
    "global_principle": "Full-width bars for orientation + actions; content below uses a calm max-width container only where reading is heavy.",
    "SubjectChat": {
      "placement": "Sticky to bottom of viewport (mobile + desktop). Must respect safe-area.",
      "collapsed_height": "~56px mobile, ~60px desktop",
      "expanded_height": "Thread panel max-h: 45vh mobile, 55vh desktop; never full-screen by default.",
      "z_index": "Above page content; below global dialogs. Use z-40 or z-50 depending on existing stacking.",
      "safe_area": "Always add pb-safe to the outer sticky container."
    },
    "RemindersPage": {
      "shell": "Sticky top command bar (Library-like) + content region.",
      "top_bar_height": "~56px mobile, ~64px desktop",
      "content": {
        "section_1": "‘Do this next’ focus card (single task)",
        "section_2": "Filters row (Today/Upcoming/Missed/All) as segmented control",
        "section_3": "Plans log list/table (flat, scannable)"
      },
      "density": "Default comfortable spacing; allow a ‘Compact’ toggle later (not required now)."
    }
  },
  "components_to_use_shadcn": {
    "SubjectChat": {
      "primary": [
        {
          "name": "Textarea",
          "path": "/app/frontend/src/components/ui/textarea.jsx",
          "use": "Auto-grow composer input"
        },
        {
          "name": "Button",
          "path": "/app/frontend/src/components/ui/button.jsx",
          "use": "Send, Expand/Collapse, Clear"
        },
        {
          "name": "ScrollArea",
          "path": "/app/frontend/src/components/ui/scroll-area.jsx",
          "use": "Thread viewport"
        },
        {
          "name": "Avatar",
          "path": "/app/frontend/src/components/ui/avatar.jsx",
          "use": "User/AI identity dots"
        },
        {
          "name": "Tooltip",
          "path": "/app/frontend/src/components/ui/tooltip.jsx",
          "use": "Icon button labels"
        },
        {
          "name": "Separator",
          "path": "/app/frontend/src/components/ui/separator.jsx",
          "use": "Hairline between thread and composer"
        },
        {
          "name": "Collapsible",
          "path": "/app/frontend/src/components/ui/collapsible.jsx",
          "use": "Collapsed vs expanded states"
        }
      ],
      "optional": [
        {
          "name": "Drawer",
          "path": "/app/frontend/src/components/ui/drawer.jsx",
          "use": "Mobile-only ‘Full thread’ mode if needed later"
        }
      ]
    },
    "RemindersPage": {
      "primary": [
        {
          "name": "Breadcrumb",
          "path": "/app/frontend/src/components/ui/breadcrumb.jsx",
          "use": "Top bar orientation (optional)"
        },
        {
          "name": "Tabs",
          "path": "/app/frontend/src/components/ui/tabs.jsx",
          "use": "Filters: Today/Upcoming/Missed/All (styled as command bar segmented control)"
        },
        {
          "name": "Card",
          "path": "/app/frontend/src/components/ui/card.jsx",
          "use": "Single ‘Do this next’ focus card only"
        },
        {
          "name": "Badge",
          "path": "/app/frontend/src/components/ui/badge.jsx",
          "use": "Status badges (done/missed/rescheduled)"
        },
        {
          "name": "Table",
          "path": "/app/frontend/src/components/ui/table.jsx",
          "use": "Plans log (desktop)"
        },
        {
          "name": "Accordion or Collapsible",
          "path": "/app/frontend/src/components/ui/accordion.jsx",
          "use": "Mobile list rows expand for details/actions"
        },
        {
          "name": "DropdownMenu",
          "path": "/app/frontend/src/components/ui/dropdown-menu.jsx",
          "use": "Inline row actions (Mark done / Reschedule / Snooze)"
        },
        {
          "name": "Calendar",
          "path": "/app/frontend/src/components/ui/calendar.jsx",
          "use": "Reschedule popover"
        },
        {
          "name": "Popover",
          "path": "/app/frontend/src/components/ui/popover.jsx",
          "use": "Date picker + quick reschedule presets"
        },
        {
          "name": "Command",
          "path": "/app/frontend/src/components/ui/command.jsx",
          "use": "Optional: quick search/filter within plans log"
        },
        {
          "name": "Skeleton",
          "path": "/app/frontend/src/components/ui/skeleton.jsx",
          "use": "Loading states"
        }
      ]
    }
  },
  "surface_1_subject_chat": {
    "component_name": "SubjectChat",
    "intent": "A full-width, modern, Library-like bottom bar that expands upward into a short contextual thread.",
    "states": {
      "collapsed": {
        "ui": [
          "Full-width sticky bar with subtle gold hairline top border",
          "Left: subject chip (e.g., ‘Asking about: Jordan’) + optional page scope (e.g., ‘Red Flags’)",
          "Center: single-line input placeholder (read-only until focused is OK)",
          "Right: icon buttons (Expand, Send disabled, More)"
        ],
        "behavior": [
          "Tap/click anywhere in input area expands",
          "Keyboard shortcut: / focuses composer when bar is visible",
          "Esc collapses if empty"
        ]
      },
      "expanded": {
        "ui": [
          "Thread viewport appears above bar (max height capped)",
          "Composer remains pinned at bottom",
          "Show 3 suggested prompts as small pills above input (optional)"
        ],
        "behavior": [
          "Auto-scroll thread to bottom on new messages",
          "If user scrolls up, show ‘Jump to latest’ mini button"
        ]
      },
      "thinking": {
        "ui": [
          "AI avatar uses existing .bm-think-avatar animation",
          "Optional shimmer text using .bm-think-shimmer-text for ‘Thinking…’"
        ]
      },
      "error": {
        "ui": [
          "Inline error line above composer (not toast-only)",
          "Retry button"
        ]
      }
    },
    "visual_spec": {
      "bar_surface": {
        "classes": "sticky bottom-0 z-40 w-full border-t border-border bg-background/92 backdrop-blur supports-[backdrop-filter]:bg-background/70 pb-safe",
        "detail": "Use backdrop blur for modernity; keep opacity high enough for readability. Add .bm-noise on the bar container only if it doesn’t reduce legibility."
      },
      "hairline": {
        "implementation": "Place a div with className='bm-gold-hairline' directly above the bar (or inside as first child)."
      },
      "composer": {
        "input": {
          "classes": "bm-magic-scope w-full resize-none rounded-xl border border-border bg-card/60 px-3 py-2 text-sm shadow-sm focus-visible:outline-none",
          "note": "Wrap the composer area in .bm-magic-scope so it inherits the existing magical input styling and studio accent aura."
        },
        "send_button": {
          "classes": "bm-focus-glow rounded-xl",
          "accent": "Use Button variant that reads primary/gold; avoid gradients on small buttons."
        }
      },
      "messages": {
        "layout": "Two-column alignment: user messages right, AI left. Keep bubbles subtle (no bright fills).",
        "bubble_classes": {
          "user": "ml-auto max-w-[85%] rounded-2xl bg-foreground text-background px-3 py-2 text-sm shadow-sm",
          "ai": "mr-auto max-w-[85%] rounded-2xl bg-card text-card-foreground px-3 py-2 text-sm border border-border"
        },
        "meta": "Timestamp + model label in text-xs text-muted-foreground; keep hidden by default on mobile, show on hover/focus within row on desktop."
      }
    },
    "micro_interactions": {
      "expand_collapse": "Animate height/opacity only (no transition:all). Use Tailwind transition-[height,opacity] duration-200 ease-out.",
      "send": "On send: optional sparkle burst using existing .bm-spell-shockwave + .bm-spell-sparkle (only if already used elsewhere; otherwise skip).",
      "hover": "Icon buttons: transition-colors duration-150; subtle bg-accent on hover.",
      "scroll": "Thread viewport uses .bm-scroll for momentum scrolling + custom scrollbar."
    },
    "accessibility": {
      "keyboard": [
        "Tab order: subject chip (if clickable) → textarea → send → expand → more",
        "Esc collapses when expanded (if safe)",
        "Enter submits; Shift+Enter newline; IME-safe handling"
      ],
      "aria": [
        "Textarea has aria-label like 'Ask about this person'",
        "Thread region role='log' aria-live='polite'"
      ]
    },
    "data_testids": {
      "root": "subject-chat",
      "expand_button": "subject-chat-expand-button",
      "collapse_button": "subject-chat-collapse-button",
      "composer_textarea": "subject-chat-composer-textarea",
      "send_button": "subject-chat-send-button",
      "thread": "subject-chat-thread",
      "jump_latest": "subject-chat-jump-to-latest-button",
      "error": "subject-chat-error"
    },
    "js_scaffold_notes": {
      "state": "useState for isExpanded, inputValue, messages, isThinking, error; useRef for scroll viewport.",
      "autogrow": "Use textareaRef + set height to scrollHeight on input (cap at ~160px).",
      "scroll_lock": "When expanded, prevent page behind from jumping by keeping bar sticky (not fixed) unless necessary."
    }
  },
  "surface_2_reminders_page": {
    "page_name": "RemindersPage",
    "intent": "ADHD-friendly running plans log: one primary next action + calm scannable log.",
    "information_architecture": {
      "top_command_bar": [
        "Left: page title ‘Reminders’ + small subtitle ‘Running Plans Log’",
        "Center: filter tabs (Today/Upcoming/Missed/All)",
        "Right: search (optional) + ‘Add plan’ (optional) + overflow menu"
      ],
      "primary_focus": "A single ‘Do this next’ card always visible near top.",
      "secondary": "Below: flat list/table of all plans with status + quick actions."
    },
    "visual_spec": {
      "top_bar": {
        "classes": "sticky top-0 z-30 w-full border-b border-border bg-background/92 backdrop-blur supports-[backdrop-filter]:bg-background/70 pt-safe",
        "inside_layout": "Use a 3-column grid: left title, center filters (scrollable on mobile), right actions.",
        "hairline": "Optionally add bm-gold-hairline under the bar for the Library-like premium line."
      },
      "filters": {
        "component": "Tabs",
        "mobile": "Make the tabs row horizontally scrollable with bm-no-scrollbar; keep each tab min-w-fit.",
        "classes": "Use subtle pill tabs: bg-muted text-foreground; active tab uses border + slight gold tint (bg-[hsl(var(--gold)/0.10)])."
      },
      "do_this_next_card": {
        "component": "Card",
        "classes": "bm-hero-glow bm-noise rounded-2xl border border-border bg-card/70 p-4 md:p-6",
        "content": [
          "Title (Playfair): ‘Do this next’",
          "Task name (Space Grotesk): 1 line max + optional 2nd line details",
          "Actions: Mark done, Reschedule (popover calendar), Skip (missed)"
        ],
        "rule": "This is the only ‘hero-ish’ element on the page. Everything else stays flat."
      },
      "plans_log": {
        "desktop": {
          "component": "Table",
          "columns": [
            "Plan",
            "Source (studio/page)",
            "Due",
            "Status",
            "Actions"
          ],
          "row_style": "Use Library-like hover: apply class lib-explorer-row to each row wrapper for subtle hover tint."
        },
        "mobile": {
          "component": "Accordion or Collapsible list",
          "row": "Collapsed row shows Plan + Due + Status badge; expand reveals actions + source + notes."
        }
      },
      "status_badges": {
        "done": "Badge with bg-[hsl(var(--pop-lime)/0.18)] text-[hsl(var(--t2-fg))] border-[hsl(var(--pop-lime)/0.35)]",
        "missed": "Badge with bg-[hsl(var(--pop-red)/0.14)] text-[hsl(var(--t3-fg))] border-[hsl(var(--pop-red)/0.35)]",
        "rescheduled": "Badge with bg-[hsl(var(--gold)/0.14)] text-[hsl(var(--gold-dark))] border-[hsl(var(--gold)/0.35)]"
      }
    },
    "empty_states": {
      "new_user": {
        "copy": "‘No plans yet. Save action steps anywhere in BrightMind and they’ll show up here.’",
        "cta": "Button: ‘Go to Self-Improvement’ or ‘Create a plan’",
        "visual": "Use a calm icon (lucide) + short bullets; avoid illustrations unless already used elsewhere."
      },
      "filter_empty": {
        "copy": "‘Nothing in Missed. Nice.’",
        "cta": "Link-style button to view All"
      }
    },
    "micro_interactions": {
      "row_actions": "Inline actions appear on hover (desktop) or inside expanded accordion (mobile).",
      "status_change": "Optimistic UI: badge animates with transition-colors duration-150; show sonner toast confirmation.",
      "focus": "Use bm-focus-glow on primary buttons; visible focus ring on tabs and row action menus."
    },
    "accessibility": {
      "scanability": [
        "Use consistent iconography and keep action labels explicit",
        "Avoid color-only status: include text label + icon"
      ],
      "keyboard": [
        "Tabs navigable via arrow keys (shadcn Tabs supports)",
        "Table rows: actions reachable via Tab; dropdown menu accessible"
      ]
    },
    "data_testids": {
      "page": "reminders-page",
      "topbar": "reminders-topbar",
      "filter_tabs": "reminders-filter-tabs",
      "do_next_card": "reminders-do-next-card",
      "do_next_done": "reminders-do-next-mark-done-button",
      "do_next_reschedule": "reminders-do-next-reschedule-button",
      "do_next_skip": "reminders-do-next-skip-button",
      "plans_table": "reminders-plans-table",
      "plans_search": "reminders-plans-search-input",
      "empty_state": "reminders-empty-state"
    }
  },
  "icons_and_assets": {
    "icons": {
      "library": "lucide-react (already typical in shadcn setups). Use: Search, ChevronUp, ChevronDown, Send, Calendar, CheckCircle2, XCircle, RotateCcw, MoreHorizontal.",
      "rule": "No emoji icons."
    },
    "image_urls": {
      "note": "No new imagery required for these two surfaces; keep them UI-native and consistent with Personal Library. If an empty-state illustration is desired later, use a monochrome line Lottie with gold accent only."
    }
  },
  "additional_libraries": {
    "required": [],
    "optional": [
      {
        "name": "framer-motion",
        "why": "For smooth expand/collapse and message entrance animations without hacky CSS height transitions.",
        "install": "npm i framer-motion",
        "usage": "Use motion.div for the expandable thread panel; animate opacity + y only; respect prefers-reduced-motion."
      }
    ]
  },
  "instructions_to_main_agent": [
    "Implement SubjectChat as a reusable component that can be dropped into People detail and Self-Improvement report pages without inheriting the studio card look.",
    "Use sticky full-width bars (top for Reminders, bottom for SubjectChat) with backdrop-blur and gold hairlines to match Personal Library.",
    "Do not add new palette variables; alias existing tokens via component-scoped CSS vars only.",
    "Ensure mobile safe-area padding on sticky bars (pb-safe/pt-safe).",
    "Use shadcn/ui components from /frontend/src/components/ui only (Textarea, ScrollArea, Tabs, Table, Popover+Calendar, DropdownMenu, Badge, Card).",
    "All interactive elements and key info must include stable data-testid attributes (kebab-case) as specified.",
    "Avoid boxed ‘studio canvas’ chat styling; the SubjectChat must feel like a command bar that expands upward.",
    "Keep Reminders page low cognitive load: one prominent next task, everything else flat and scannable."
  ],
  "general_ui_ux_design_guidelines_appendix": "<General UI UX Design Guidelines>  \n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
