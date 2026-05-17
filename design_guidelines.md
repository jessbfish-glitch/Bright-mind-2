{
  "brand_identity": {
    "name_suggestions": [
      "BrightMind",
      "FocusFlow",
      "KiteChat",
      "ClearCue"
    ],
    "positioning": "A free, multi‑modal AI assistant designed for ADHD brains: bold accents on calm surfaces, one obvious next action, and frictionless switching between Chat / Vision / PDF / Image Gen.",
    "brand_attributes": [
      "joyful-but-trustworthy",
      "high-clarity",
      "fast-feedback",
      "low-cognitive-load",
      "modern editorial"
    ],
    "logo_concept": {
      "mark": "A simple ‘kite’/cursor shape inside a rounded square (suggests guidance + direction).",
      "construction": "2-layer mark: outer rounded square (app container), inner angled pointer (primary action).",
      "color_usage": "Solid accent fill only (no gradients on logo). Use Ocean Teal in light mode, Mint in dark mode.",
      "favicon": "Rounded square with the pointer cutout; keep it 1-color for legibility."
    },
    "tagline": "Everything you need. One clear next step."
  },

  "design_personality": {
    "style_fusion": [
      "Claude-like calm editorial spacing",
      "Perplexity-like structured rails",
      "ADHD-friendly high-contrast + big targets",
      "Bold accent glows (restricted gradients)"
    ],
    "layout_principles": {
      "primary": "Bento + rails: left history rail, center conversation, optional right drawer only when needed.",
      "reading_flow": "F-pattern on desktop; single-column on mobile with bottom composer fixed.",
      "cognitive_load_rules": [
        "One primary CTA per view (New Chat / Send / Generate).",
        "Keep secondary actions hidden until hover/focus (rename/delete).",
        "Use clear dividers and section headers; avoid dense toolbars.",
        "Prefer short labels + icons; avoid long paragraphs in UI chrome."
      ]
    }
  },

  "color_system": {
    "notes": [
      "No purple for AI chat brand accents.",
      "Use vibrant accents on calm neutrals.",
      "Gradients only as decorative section backgrounds (<=20% viewport)."
    ],
    "palette_light": {
      "bg": "#F8FAFC",
      "surface": "#FFFFFF",
      "surface_2": "#F1F5F9",
      "text": "#0B1220",
      "text_muted": "#475569",
      "border": "#E2E8F0",
      "primary": "#0EA5A4",
      "primary_hover": "#0B8E8D",
      "accent_peach": "#FB923C",
      "accent_sky": "#38BDF8",
      "success": "#22C55E",
      "warning": "#F59E0B",
      "danger": "#EF4444",
      "focus_ring": "#0EA5A4"
    },
    "palette_dark": {
      "bg": "#070B12",
      "surface": "#0B1220",
      "surface_2": "#0F1B2D",
      "text": "#EAF2FF",
      "text_muted": "#9FB0C6",
      "border": "#1E2A3D",
      "primary": "#34D399",
      "primary_hover": "#22C55E",
      "accent_peach": "#FDBA74",
      "accent_sky": "#7DD3FC",
      "success": "#22C55E",
      "warning": "#FBBF24",
      "danger": "#F87171",
      "focus_ring": "#34D399"
    },
    "semantic_tokens_hsl_for_shadcn": {
      "light": {
        "--background": "210 40% 98%",
        "--foreground": "222 47% 11%",
        "--card": "0 0% 100%",
        "--card-foreground": "222 47% 11%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "222 47% 11%",
        "--primary": "180 84% 35%",
        "--primary-foreground": "210 40% 98%",
        "--secondary": "210 40% 96%",
        "--secondary-foreground": "222 47% 11%",
        "--muted": "210 40% 96%",
        "--muted-foreground": "215 16% 35%",
        "--accent": "210 40% 96%",
        "--accent-foreground": "222 47% 11%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "210 40% 98%",
        "--border": "214 32% 91%",
        "--input": "214 32% 91%",
        "--ring": "180 84% 35%",
        "--radius": "0.75rem"
      },
      "dark": {
        "--background": "222 47% 5%",
        "--foreground": "210 40% 98%",
        "--card": "222 47% 9%",
        "--card-foreground": "210 40% 98%",
        "--popover": "222 47% 9%",
        "--popover-foreground": "210 40% 98%",
        "--primary": "158 64% 52%",
        "--primary-foreground": "222 47% 11%",
        "--secondary": "215 28% 14%",
        "--secondary-foreground": "210 40% 98%",
        "--muted": "215 28% 14%",
        "--muted-foreground": "215 20% 70%",
        "--accent": "215 28% 14%",
        "--accent-foreground": "210 40% 98%",
        "--destructive": "0 62% 35%",
        "--destructive-foreground": "210 40% 98%",
        "--border": "215 28% 18%",
        "--input": "215 28% 18%",
        "--ring": "158 64% 52%",
        "--radius": "0.75rem"
      }
    }
  },

  "gradients_and_texture": {
    "gradient_restriction_rule": {
      "prohibited": [
        "blue-500 to purple-600",
        "purple-500 to pink-500",
        "green-500 to blue-500",
        "red to pink",
        "any dark/saturated neon gradient"
      ],
      "limits": [
        "Never let gradients cover more than 20% of the viewport.",
        "Never apply gradients to text-heavy reading areas.",
        "Never use gradients on small UI elements (<100px width).",
        "Never stack multiple gradient layers in the same viewport."
      ],
      "enforcement": "If gradient area exceeds 20% of viewport OR impacts readability, fallback to solid colors."
    },
    "allowed_gradients": {
      "hero_glow_light": "radial-gradient(600px circle at 20% 10%, rgba(56,189,248,0.22), transparent 55%), radial-gradient(700px circle at 80% 0%, rgba(251,146,60,0.18), transparent 60%)",
      "hero_glow_dark": "radial-gradient(700px circle at 20% 10%, rgba(52,211,153,0.18), transparent 55%), radial-gradient(700px circle at 80% 0%, rgba(125,211,252,0.14), transparent 60%)",
      "cta_sheen": "linear-gradient(135deg, rgba(14,165,164,0.18), rgba(56,189,248,0.14))"
    },
    "noise_overlay": {
      "css": ".noise::before{content:'';position:absolute;inset:0;background-image:url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"120\" height=\"120\"><filter id=\"n\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.9\" numOctaves=\"3\" stitchTiles=\"stitch\"/></filter><rect width=\"120\" height=\"120\" filter=\"url(%23n)\" opacity=\"0.08\"/></svg>');mix-blend-mode:overlay;pointer-events:none;border-radius:inherit;}",
      "usage": "Apply to hero background wrappers and large empty states only (not message content)."
    }
  },

  "typography": {
    "font_pairing": {
      "heading": "Space Grotesk (Google Fonts)",
      "body": "Figtree (Google Fonts)",
      "mono": "Source Code Pro (Google Fonts)"
    },
    "why": "Space Grotesk gives modern ‘AI product’ punch without feeling corporate; Figtree is highly readable for ADHD with friendly shapes; Source Code Pro for code blocks.",
    "type_scale_tailwind": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight",
      "h2": "text-base md:text-lg font-medium text-muted-foreground",
      "body": "text-sm md:text-base leading-[1.65]",
      "small": "text-xs md:text-sm text-muted-foreground"
    },
    "dyslexia_friendly_toggle": {
      "font": "Atkinson Hyperlegible (Google Fonts)",
      "implementation_note": "Toggle adds class `font-dyslexia` on <html> or <body> and maps to Atkinson Hyperlegible. Keep line-height >= 1.7 in this mode."
    }
  },

  "spacing_and_layout": {
    "spacing_scale": {
      "xs": "4px",
      "sm": "8px",
      "md": "12px",
      "lg": "16px",
      "xl": "24px",
      "2xl": "32px",
      "3xl": "48px"
    },
    "touch_targets": {
      "min_height": "44px",
      "min_icon_button": "44x44",
      "composer": "Textarea min-h 52px; send button 44px"
    },
    "grid": {
      "desktop": "Sidebar 280px (collapsible to 72px) + main fluid (max-w 900-980px for reading) + optional right drawer 360px",
      "mobile": "Single column; sidebar becomes Sheet/Drawer; composer fixed bottom"
    },
    "container_rules": [
      "Never center-align the entire app container.",
      "Keep message column max width for readability (prose-like).",
      "Use generous vertical rhythm: 24–32px between major sections."
    ]
  },

  "components": {
    "component_path": {
      "shadcn_ui": "/app/frontend/src/components/ui/",
      "use_these": [
        "button.jsx",
        "input.jsx",
        "textarea.jsx",
        "card.jsx",
        "tabs.jsx",
        "badge.jsx",
        "avatar.jsx",
        "dropdown-menu.jsx",
        "select.jsx",
        "sheet.jsx",
        "drawer.jsx",
        "dialog.jsx",
        "scroll-area.jsx",
        "separator.jsx",
        "skeleton.jsx",
        "tooltip.jsx",
        "switch.jsx",
        "slider.jsx",
        "sonner.jsx",
        "calendar.jsx"
      ]
    },

    "buttons": {
      "shape": "Glass/Neomorphic-lite: rounded-xl (12px), subtle shadow, clear focus ring.",
      "variants": {
        "primary": {
          "tailwind": "h-11 px-4 rounded-xl bg-primary text-primary-foreground shadow-sm hover:bg-[color:var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "notes": "No gradients on buttons; use solid primary for clarity."
        },
        "secondary": {
          "tailwind": "h-11 px-4 rounded-xl bg-secondary text-secondary-foreground border border-border hover:bg-muted",
          "notes": "Used for ‘New Chat’ on desktop when primary is Send."
        },
        "ghost": {
          "tailwind": "h-11 px-3 rounded-xl hover:bg-muted text-foreground",
          "notes": "Icon buttons in toolbars; always add tooltip."
        },
        "danger": {
          "tailwind": "h-11 px-4 rounded-xl bg-destructive text-destructive-foreground hover:opacity-90",
          "notes": "Delete conversation confirmation only."
        }
      },
      "micro_interactions": {
        "hover": "shadow-sm -> shadow-md + background tint",
        "press": "active:scale-[0.98]",
        "loading": "show spinner + keep width stable"
      },
      "data_testid_examples": [
        "data-testid=\"new-chat-button\"",
        "data-testid=\"composer-send-button\"",
        "data-testid=\"auth-login-submit-button\""
      ]
    },

    "inputs": {
      "base": {
        "tailwind": "h-11 rounded-xl bg-background border border-input px-3 text-sm md:text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "notes": "Avoid overly thin borders; ADHD users benefit from clear boundaries."
      },
      "textarea_composer": {
        "tailwind": "min-h-[52px] max-h-[180px] resize-none rounded-2xl border border-input bg-background px-4 py-3 leading-[1.55] focus-visible:ring-2 focus-visible:ring-ring",
        "extras": "Add subtle inner shadow: shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] in light mode."
      },
      "file_dropzone": {
        "tailwind": "rounded-2xl border border-dashed border-border bg-secondary/40 hover:bg-secondary/60 p-4",
        "notes": "Only show dropzone in Vision/PDF modes to reduce clutter."
      }
    },

    "cards": {
      "base": "rounded-2xl border border-border bg-card shadow-[0_1px_0_rgba(15,23,42,0.04)]",
      "prompt_suggestion_card": {
        "tailwind": "group rounded-2xl border border-border bg-card p-4 hover:shadow-md hover:-translate-y-[1px] transition-[box-shadow,transform]",
        "accent_bar": "Add a 4px left accent bar using mode color (teal/sky/amber).",
        "data_testid": "prompt-suggestion-card"
      }
    },

    "sidebar": {
      "desktop": {
        "layout": "Top: logo + New Chat. Middle: ScrollArea conversation list. Bottom: profile/settings.",
        "conversation_row": {
          "tailwind": "group flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-muted focus-within:bg-muted",
          "title": "truncate text-sm",
          "actions": "Rename/Delete icon buttons appear on hover/focus only (opacity-0 group-hover:opacity-100).",
          "data_testid": [
            "conversation-list-item",
            "conversation-rename-button",
            "conversation-delete-button"
          ]
        },
        "collapse": "Collapsed state shows icons only; keep tooltips."
      },
      "mobile": {
        "pattern": "Use Sheet (slide-over) from left with overlay; close on conversation select.",
        "component": "sheet.jsx",
        "data_testid": "mobile-sidebar-sheet"
      }
    },

    "topbar": {
      "elements": [
        "Editable conversation title",
        "Mode badge",
        "Model picker",
        "Optional: Focus mode toggle"
      ],
      "tailwind": "sticky top-0 z-20 bg-background/80 backdrop-blur border-b border-border",
      "data_testid": {
        "title": "conversation-title-input",
        "model_picker": "model-picker",
        "mode_badge": "mode-badge"
      }
    },

    "message_thread": {
      "bubble_rules": [
        "User messages: solid surface_2 with border; right aligned.",
        "Assistant messages: white card (light) / surface (dark) with subtle border; left aligned.",
        "Keep max width ~ 72ch; avoid full-width paragraphs."
      ],
      "assistant_bubble": "rounded-2xl border border-border bg-card px-4 py-3",
      "user_bubble": "rounded-2xl border border-border bg-secondary px-4 py-3",
      "meta_row": "small timestamp + model badge; keep muted",
      "markdown": {
        "prose": "Use Tailwind typography plugin if available; otherwise define .markdown styles: headings, lists, code.",
        "code_block": {
          "container": "rounded-xl border border-border bg-[#0B1220] text-[#EAF2FF] overflow-hidden",
          "header": "flex items-center justify-between px-3 py-2 bg-black/20",
          "copy_button": "ghost icon button with tooltip",
          "data_testid": "codeblock-copy-button"
        }
      },
      "attachments": {
        "image_card": "Use Card + AspectRatio; show caption + actions (download/save).",
        "file_chip": "Badge variant secondary with file icon; click opens preview dialog."
      }
    },

    "composer": {
      "structure": [
        "Mode Tabs (Chat/Vision/PDF/Image)",
        "Conditional upload area (Vision/PDF)",
        "Textarea",
        "Mic button",
        "Send/Generate button"
      ],
      "layout_tailwind": "sticky bottom-0 z-20 bg-background/90 backdrop-blur border-t border-border",
      "mode_tabs": {
        "component": "tabs.jsx",
        "tailwind": "rounded-2xl bg-secondary p-1",
        "data_testid": "composer-mode-tabs"
      },
      "mic_button": {
        "tailwind": "h-11 w-11 rounded-xl border border-border bg-card hover:bg-muted",
        "states": [
          "idle",
          "listening (pulse ring)",
          "error (toast)"
        ],
        "data_testid": "composer-mic-button"
      },
      "send_button": {
        "tailwind": "h-11 rounded-xl px-4 bg-primary text-primary-foreground",
        "data_testid": "composer-send-button"
      }
    },

    "dialogs_drawers": {
      "confirm_delete": {
        "component": "alert-dialog.jsx",
        "copy": "Keep copy short and reassuring. Provide ‘Cancel’ and ‘Delete’.",
        "data_testid": "delete-conversation-dialog"
      },
      "settings": {
        "component": "drawer.jsx (mobile) + sheet.jsx (desktop optional)",
        "sections": [
          "Theme",
          "Focus mode",
          "Font size",
          "Dyslexia-friendly font",
          "Sign out"
        ],
        "data_testid": "settings-drawer"
      }
    },

    "toasts": {
      "library": "sonner",
      "component": "/app/frontend/src/components/ui/sonner.jsx",
      "usage": "Use for upload success/failure, copied to clipboard, auth errors. Keep messages short.",
      "data_testid": "toast"
    },

    "loading_states": {
      "skeleton": {
        "component": "skeleton.jsx",
        "patterns": [
          "Conversation list skeleton rows",
          "Message bubble skeletons",
          "Gallery grid skeleton cards"
        ]
      },
      "copy": [
        "‘Thinking…’ (not ‘Loading…’)",
        "‘Generating image… this can take ~10s’"
      ]
    }
  },

  "adhd_friendly_principles": {
    "must_do": [
      "High contrast text on calm backgrounds; avoid low-contrast gray-on-gray.",
      "Line height 1.6+ for message content.",
      "Large touch targets (>=44px).",
      "Clear section dividers (topbar border, composer border).",
      "Progressive disclosure: hide advanced controls until needed.",
      "Focus mode: hide sidebar + reduce decorative glows.",
      "Prompt suggestions: 4 cards max; short verbs; one tap to start.",
      "Avoid autoplay animations; respect prefers-reduced-motion."
    ],
    "focus_mode_behavior": {
      "what_changes": [
        "Collapse sidebar automatically",
        "Hide hero glow/noise overlays",
        "Increase message column max width slightly",
        "Reduce non-essential badges"
      ],
      "data_testid": "focus-mode-toggle"
    },
    "empty_state_prompt_cards": {
      "labels": [
        "Plan my day",
        "Summarize a PDF",
        "Explain this image",
        "Generate an image"
      ],
      "rule": "Keep each card to 2 lines max."
    }
  },

  "motion_guidelines": {
    "principles": [
      "Purposeful micro-interactions only.",
      "No universal transition: never use transition-all.",
      "Prefer 120–180ms for hover, 180–240ms for enter/exit.",
      "Respect prefers-reduced-motion: disable transforms/pulses."
    ],
    "recommended_library": {
      "name": "framer-motion",
      "install": "npm i framer-motion",
      "use_cases": [
        "Sidebar open/close",
        "Prompt cards entrance",
        "Message bubble appear (fade + slight slide)"
      ]
    },
    "micro_interactions": {
      "prompt_cards": "hover:-translate-y-[1px] + shadow-md",
      "conversation_row": "background tint on hover + actions fade in",
      "mic_listening": "ring pulse using animate-[pulse_1.2s_ease-in-out_infinite] on a pseudo element"
    }
  },

  "accessibility": {
    "wcag": "AA minimum",
    "focus": [
      "Always visible focus ring (ring-2 ring-ring ring-offset-2).",
      "Ensure focus order: sidebar -> topbar -> thread -> composer.",
      "Keyboard shortcuts: / to focus composer; Cmd/Ctrl+K for command palette (optional)."
    ],
    "aria": [
      "All icon buttons must have aria-label.",
      "Tabs must announce selected state.",
      "Uploads must announce progress via aria-live polite."
    ],
    "reduced_motion": "Wrap motion components with prefers-reduced-motion checks; disable pulsing mic ring.",
    "color_contrast": "Use text (#0B1220 on #F8FAFC) and ensure muted text still passes for small sizes; avoid ultra-light grays."
  },

  "extra_libraries": {
    "markdown_and_code": {
      "needs": [
        "react-markdown",
        "remark-gfm",
        "rehype-highlight or prismjs",
        "react-syntax-highlighter (alternative)"
      ],
      "install": "npm i react-markdown remark-gfm rehype-highlight highlight.js",
      "copy_button": "Use navigator.clipboard.writeText + sonner toast."
    },
    "virtualization": {
      "library": "react-virtuoso",
      "install": "npm i react-virtuoso",
      "use": "Virtualize long message threads for performance; keep scroll-to-bottom behavior stable."
    }
  },

  "wireframes": {
    "auth_login_signup": {
      "layout": "Split-screen on desktop; stacked on mobile.",
      "desktop": [
        "Left: marketing panel with mild hero glow + 3 bullets (Free, Multi‑modal, ADHD-friendly focus mode).",
        "Right: auth card (max-w 420) with email/password + primary CTA."
      ],
      "mobile": [
        "Top: compact brand header",
        "Middle: auth form",
        "Bottom: 2 prompt-like reassurance bullets"
      ],
      "data_testid": {
        "email": "auth-email-input",
        "password": "auth-password-input",
        "submit": "auth-submit-button",
        "switch": "auth-switch-link"
      }
    },

    "main_empty_state": {
      "layout": [
        "Topbar visible",
        "Center hero: H1 + H2 + composer",
        "Below: 2x2 prompt suggestion cards (max 4)"
      ],
      "hero_background": "Use hero_glow_light/dark + noise overlay; keep it behind content and limited height (~240-320px).",
      "data_testid": {
        "prompt_grid": "empty-state-prompt-grid",
        "prompt_card": "prompt-suggestion-card"
      }
    },

    "active_chat": {
      "desktop": [
        "Left sidebar (history)",
        "Topbar (title editable + model picker + mode badge)",
        "Thread (virtualized)",
        "Composer (sticky bottom)"
      ],
      "mobile": [
        "Topbar with hamburger -> Sheet sidebar",
        "Thread",
        "Composer fixed"
      ],
      "data_testid": {
        "thread": "message-thread",
        "message": "chat-message",
        "composer": "composer"
      }
    },

    "image_generation_gallery": {
      "layout": [
        "Topbar: title + model picker (gpt-image-1 / nano banana)",
        "Main: grid (2 cols mobile, 3-4 cols desktop) of image cards",
        "Each card: image preview + prompt snippet + actions (download/save)"
      ],
      "data_testid": {
        "gallery_grid": "image-gallery-grid",
        "gallery_card": "image-gallery-card",
        "download": "image-download-button",
        "save": "image-save-button"
      }
    },

    "settings_drawer": {
      "layout": [
        "Drawer/Sheet with clear section headers",
        "Theme toggle (light/dark)",
        "Focus mode switch",
        "Font size slider",
        "Dyslexia font switch",
        "Sign out button"
      ],
      "data_testid": {
        "theme_toggle": "theme-toggle",
        "font_slider": "font-size-slider",
        "dyslexia_toggle": "dyslexia-font-toggle",
        "signout": "signout-button"
      }
    }
  },

  "image_urls": {
    "hero_backgrounds": [
      {
        "url": "https://images.unsplash.com/photo-1707209856577-eeea3627f8bf?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85",
        "usage": "Auth marketing panel background (blurred, with overlay)"
      },
      {
        "url": "https://images.unsplash.com/photo-1642754389554-50ec2f21a513?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85",
        "usage": "Empty state hero background (very subtle, behind content)"
      }
    ],
    "auth_marketing_photos": [
      {
        "url": "https://images.unsplash.com/photo-1649767428212-7590dbf20116?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85",
        "usage": "Auth split-screen friendly human photo (optional; keep small and not distracting)"
      }
    ]
  },

  "instructions_to_main_agent": {
    "global_css_updates": [
      "Replace default App.css centered header styles; avoid .App { text-align:center }.",
      "Update index.css :root and .dark tokens to match semantic_tokens_hsl_for_shadcn.",
      "Add font imports in index.html (Google Fonts) and set body font to Figtree; headings use Space Grotesk via utility class.",
      "Add `.noise` helper class for hero wrappers only."
    ],
    "testing_attributes": "Add data-testid to all interactive elements (buttons, inputs, tabs, menu items) and key info (conversation title, model name, error text). Use kebab-case role-based names.",
    "component_build_order": [
      "AppShell (sidebar + topbar + thread + composer)",
      "Auth screens",
      "Empty state prompt grid",
      "Gallery",
      "Settings drawer",
      "Markdown + code blocks + copy",
      "Virtualized thread"
    ],
    "do_not_do": [
      "Do not use transition-all.",
      "Do not use purple accents.",
      "Do not apply gradients to cards or reading areas.",
      "Do not clutter composer with all controls at once; show conditional UI per mode."
    ]
  },

  "general_ui_ux_design_guidelines_appendix": "<General UI UX Design Guidelines>  \n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
