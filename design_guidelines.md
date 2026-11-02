{
  "feature": "BrightMind \u2192 Journal Studio \u2192 Book Builder (Editor Screen) redesign to feel like Shutterfly-style page-flow editor",
  "non_negotiables": {
    "theme": "DO NOT introduce new hues. Reuse the existing Journal studio theme tokens already passed via ThemedStudioShell: theme.accent, theme.accent2, theme.surface, theme.text, theme.muted, theme.border.",
    "scope": [
      "Restyle editor screen only (filmstrip + canvas + toolbars + new Photos tray + dialogs).",
      "Printing-to-PDF and auto-save already work; only add visible UI states.",
      "Add NEW capability: upload user photos and apply to active page (as alternative to AI illustration).",
      "Keep dnd-kit for drag reorder.",
      "React + Tailwind + shadcn/ui only. (No new component libraries.)",
      "Mobile-first responsive must remain."
    ],
    "testing": "All interactive and key informational elements MUST include data-testid (kebab-case, role-based)."
  },
  "visual_personality": {
    "keywords": [
      "tactile paper",
      "open-book spread illusion",
      "consumer-friendly",
      "calm + guided",
      "Shutterfly-like page flow (filmstrip + tray + canvas)"
    ],
    "do_not": [
      "No new palette, no new gradients/hero sections.",
      "No heavy gradients on reading areas.",
      "No centered app container."
    ]
  },
  "design_tokens": {
    "usage_rule": "Use ONLY theme.* tokens for any colored surfaces/borders/text. You may use Tailwind neutrals (white/black/gray) only when they are already part of shadcn semantic classes and do not introduce new hue (e.g., bg-background, text-foreground, border-border).",
    "css_custom_properties_to_define_in_component_scope": {
      "note": "Define these as inline style on the BookBuilder root container so they derive from the passed theme tokens.",
      "vars": {
        "--bb-accent": "theme.accent",
        "--bb-accent2": "theme.accent2",
        "--bb-surface": "theme.surface",
        "--bb-text": "theme.text",
        "--bb-muted": "theme.muted",
        "--bb-border": "theme.border",
        "--bb-paper": "color-mix(in oklab, var(--bb-surface) 86%, white)",
        "--bb-paper-2": "color-mix(in oklab, var(--bb-surface) 78%, white)",
        "--bb-shadow": "color-mix(in oklab, black 18%, var(--bb-accent) 10%)",
        "--bb-hairline": "color-mix(in oklab, var(--bb-border) 70%, transparent)",
        "--bb-focus": "color-mix(in oklab, var(--bb-accent) 70%, white)",
        "--bb-radius": "16px"
      }
    },
    "tailwind_mapping_examples": {
      "paper_panel": "rounded-[var(--bb-radius)] border shadow-sm bg-[var(--bb-paper)] text-[var(--bb-text)] border-[var(--bb-hairline)]",
      "muted_text": "text-[color-mix(in_oklab,var(--bb-text)_55%,transparent)]",
      "accent_pill": "bg-[color-mix(in_oklab,var(--bb-accent)_14%,white)] text-[var(--bb-text)] border border-[color-mix(in_oklab,var(--bb-accent)_35%,white)]",
      "focus_ring": "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bb-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bb-paper)]"
    }
  },
  "typography": {
    "fonts": {
      "already_in_app_css": [
        "Playfair Display (display/serif)",
        "Space Grotesk (alt display)",
        "Figtree (body)",
        "Source Code Pro (mono)",
        "Atkinson Hyperlegible (accessibility option)"
      ],
      "guidance": "Keep existing global typography. For Book Builder: use Playfair Display for page title preview (book-like), Figtree for UI chrome, Space Grotesk for toolbar labels if needed."
    },
    "scale": {
      "topbar_title": "text-base sm:text-lg font-semibold",
      "saved_indicator": "text-xs sm:text-sm",
      "toolbar_button": "text-sm",
      "filmstrip_label": "text-xs",
      "page_canvas_title": "font-display text-xl sm:text-2xl",
      "page_canvas_body": "text-sm sm:text-base leading-relaxed"
    }
  },
  "layout_and_spacing": {
    "overall_editor_grid": {
      "desktop": {
        "structure": "3-column: Filmstrip (left) | Canvas (center) | Inspector/Tray (right as collapsible) OR Tray as bottom drawer.",
        "recommended": "Filmstrip left fixed; Canvas center; Photos tray as right-side panel that can collapse to an icon rail. Keep toolbar above canvas.",
        "sizes": {
          "filmstrip_width": "w-[240px] lg:w-[280px]",
          "tray_width": "w-[280px] xl:w-[320px]",
          "canvas_max_width": "max-w-[980px]"
        },
        "gaps": "gap-4 lg:gap-6",
        "padding": "p-3 sm:p-4 lg:p-6"
      },
      "mobile": {
        "structure": "Top: title bar + saved state; then horizontal filmstrip; then canvas; Photos tray becomes a bottom Sheet/Drawer.",
        "filmstrip": "horizontal ScrollArea with snap points",
        "tray": "Sheet from bottom with 60-75% height; persistent floating action button to open tray"
      }
    },
    "open_book_spread_canvas_spec": {
      "goal": "Make the active page feel like a physical spread without changing the underlying single-page data model.",
      "composition": [
        "Center a 'spread stage' surface (like a desk) using theme.surface tint.",
        "Render TWO paper panels: left = active page (real), right = 'ghost facing page' (decorative preview) OR vice versa depending on parity. Ghost is non-interactive and slightly blurred/offset.",
        "Add a subtle gutter shadow between pages (vertical gradient strip) to imply binding.",
        "Add page edge highlight (1px inner border) and soft drop shadow to lift paper off the desk.",
        "Keep content editing only on the active page panel; ghost panel can show next/prev page title faintly or just blank texture."
      ],
      "desktop_layout": {
        "stage": "rounded-2xl border bg-[var(--bb-surface)] border-[var(--bb-hairline)] p-4 lg:p-6",
        "spread_wrapper": "grid grid-cols-2 gap-4 lg:gap-6 items-stretch",
        "paper_panel": "relative rounded-[18px] bg-[var(--bb-paper)] border border-[var(--bb-hairline)] shadow-[0_18px_50px_-30px_var(--bb-shadow)]",
        "paper_inner_padding": "p-4 sm:p-6",
        "gutter": "absolute left-1/2 top-4 bottom-4 w-[18px] -translate-x-1/2 pointer-events-none bg-[linear-gradient(to_right,transparent,rgba(0,0,0,0.08),transparent)] opacity-60",
        "ghost_page": "opacity-60 blur-[0.2px] saturate-[0.95]"
      },
      "mobile_layout": {
        "stage": "rounded-2xl border bg-[var(--bb-surface)] border-[var(--bb-hairline)] p-3",
        "spread_wrapper": "grid grid-cols-1 gap-3",
        "ghost_behavior": "Hide ghost page on small screens OR show as a collapsed 'peek' below with scale-95 and opacity-50."
      },
      "micro_interactions": {
        "page_hover": "On hover (desktop), paper shadow increases slightly: shadow-[0_22px_60px_-34px_var(--bb-shadow)] transition-shadow duration-200",
        "active_focus": "When any input inside page is focused, show a subtle accent outline on the paper: ring-1 ring-[color-mix(in_oklab,var(--bb-accent)_35%,transparent)]",
        "layout_switch": "When switching layout templates, animate content crossfade only (opacity), avoid transform-heavy transitions."
      }
    }
  },
  "components_and_paths": {
    "shadcn_primary": {
      "button": "/app/frontend/src/components/ui/button.jsx",
      "tabs": "/app/frontend/src/components/ui/tabs.jsx",
      "scroll_area": "/app/frontend/src/components/ui/scroll-area.jsx",
      "dialog": "/app/frontend/src/components/ui/dialog.jsx",
      "sheet_or_drawer": [
        "/app/frontend/src/components/ui/sheet.jsx",
        "/app/frontend/src/components/ui/drawer.jsx"
      ],
      "tooltip": "/app/frontend/src/components/ui/tooltip.jsx",
      "badge": "/app/frontend/src/components/ui/badge.jsx",
      "input": "/app/frontend/src/components/ui/input.jsx",
      "textarea": "/app/frontend/src/components/ui/textarea.jsx",
      "progress": "/app/frontend/src/components/ui/progress.jsx",
      "skeleton": "/app/frontend/src/components/ui/skeleton.jsx",
      "separator": "/app/frontend/src/components/ui/separator.jsx",
      "switch": "/app/frontend/src/components/ui/switch.jsx",
      "sonner_toast": "/app/frontend/src/components/ui/sonner.jsx"
    },
    "book_builder_specific_components_to_create": {
      "note": "Create as .js components (not .tsx).",
      "suggested_paths": [
        "/app/frontend/src/components/book-builder/BookBuilderTopBar.js",
        "/app/frontend/src/components/book-builder/BookBuilderFilmstrip.js",
        "/app/frontend/src/components/book-builder/BookSpreadCanvas.js",
        "/app/frontend/src/components/book-builder/PhotosTray.js",
        "/app/frontend/src/components/book-builder/PhotoUploadDropzone.js",
        "/app/frontend/src/components/book-builder/SavedStatusPill.js"
      ]
    }
  },
  "top_bar_and_saved_state": {
    "placement": "Top bar left: Back + Book title (editable). Right: Saved status + primary actions (Download PDF, Generate/Update).",
    "saved_indicator_states": {
      "saving": {
        "label": "Saving…",
        "visual": "Badge variant='secondary' with subtle spinner (CSS) + muted text",
        "class": "inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs border border-[var(--bb-hairline)] bg-[color-mix(in_oklab,var(--bb-surface)_70%,white)]",
        "data_testid": "book-builder-save-status"
      },
      "saved": {
        "label": "Saved",
        "visual": "Badge-like pill with check icon (lucide-react) and slightly stronger border tint",
        "class": "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs border border-[color-mix(in_oklab,var(--bb-accent)_28%,white)] bg-[color-mix(in_oklab,var(--bb-accent)_10%,white)]",
        "data_testid": "book-builder-save-status"
      },
      "error": {
        "label": "Save failed · Retry",
        "visual": "Button variant='ghost' with destructive text (use shadcn semantic destructive classes only)",
        "data_testid": "book-builder-save-retry-button"
      }
    },
    "micro_interaction": "When state flips to Saved, briefly highlight the pill background (200ms) using accent mix; respect prefers-reduced-motion."
  },
  "filmstrip_spec": {
    "desktop": {
      "container": "ScrollArea className='h-[calc(100dvh-140px)] pr-2 bm-scroll'",
      "header": "Sticky mini header: 'Pages' + count + Add Page button",
      "thumbnail_card": {
        "size": "w-full",
        "thumb": "aspect-[3/4] rounded-lg border bg-[var(--bb-paper-2)]",
        "active_state": "ring-2 ring-[color-mix(in_oklab,var(--bb-accent)_45%,white)]",
        "hover_state": "hover:bg-[color-mix(in_oklab,var(--bb-accent)_6%,white)] transition-colors duration-150",
        "meta": "Page number + optional title (truncate)"
      },
      "drag_reorder": {
        "handle": "Use a small grip icon button; keep whole card draggable on desktop.",
        "drop_feedback": "Show insertion line using accent2 mix; avoid big transforms."
      }
    },
    "mobile": {
      "container": "ScrollArea orientation='horizontal' className='w-full'",
      "thumbnail": "w-[92px] shrink-0 snap-start",
      "snap": "snap-x snap-mandatory",
      "data_testids": {
        "strip": "book-builder-filmstrip",
        "thumb": "book-builder-filmstrip-thumbnail"
      }
    }
  },
  "photos_tray_spec_new": {
    "purpose": "A dedicated tray for user-uploaded photos (not AI-generated). Users can click to apply to active page image slot, or drag onto the page.",
    "entry_points": {
      "desktop": "Right-side panel with Tabs: 'Photos' | 'AI' (optional) so users understand the alternative paths.",
      "mobile": "Bottom Sheet opened by a floating button 'Photos' (camera icon)"
    },
    "panel_layout": {
      "header": "Title 'Photos' + Upload button + optional filter/search input",
      "body": "Scrollable thumbnail grid",
      "footer": "Hint row: 'Tip: Drag onto the page or click to place.'"
    },
    "empty_state": {
      "visual": "Centered dropzone card with dashed border, small icon, and 2 CTAs: 'Upload photos' and 'Use AI illustration instead'",
      "copy": [
        "Add your own photos to use in this book.",
        "JPG/PNG/HEIC supported."
      ],
      "classes": "rounded-xl border border-dashed border-[color-mix(in_oklab,var(--bb-border)_70%,white)] bg-[color-mix(in_oklab,var(--bb-surface)_70%,white)] p-4 text-sm",
      "data_testids": {
        "dropzone": "photos-tray-dropzone",
        "upload_button": "photos-tray-upload-button",
        "use_ai_button": "photos-tray-use-ai-button"
      }
    },
    "uploading_state": {
      "behavior": "When files selected/dropped: show per-file rows with filename + Progress component; disable Apply actions until upload completes.",
      "components": ["Progress", "Skeleton"],
      "data_testid": "photos-tray-upload-progress"
    },
    "thumbnail_grid": {
      "grid": "grid grid-cols-3 gap-2 sm:grid-cols-4",
      "thumb_button": "button-like Card with AspectRatio 1/1, rounded-lg overflow-hidden border",
      "selected_state": "ring-2 ring-[color-mix(in_oklab,var(--bb-accent)_45%,white)]",
      "hover": "hover:shadow-sm transition-shadow duration-150",
      "badges": [
        "Optional 'Used' badge overlay when photo already placed in book"
      ],
      "data_testids": {
        "thumb": "photos-tray-thumbnail",
        "apply": "photos-tray-apply-to-page-button",
        "remove": "photos-tray-remove-photo-button"
      }
    },
    "apply_to_page_interaction": {
      "primary": "Click thumbnail \u2192 immediately sets active page image (replaces existing image) and shows toast 'Photo placed on page'.",
      "secondary": "Drag thumbnail onto page canvas image area \u2192 highlight drop zone with accent outline; on drop, apply.",
      "safety": "If page already has an image, show a small confirm popover/dialog: 'Replace current image?' with Replace/Cancel.",
      "data_testids": {
        "replace_confirm_dialog": "photos-tray-replace-confirm-dialog",
        "replace_confirm_button": "photos-tray-replace-confirm-button"
      }
    },
    "file_input": {
      "implementation": "Use a hidden <input type='file' multiple accept='image/*'> triggered by Button. Also support drag/drop on dropzone.",
      "data_testid": "photos-tray-file-input"
    }
  },
  "toolbar_actions": {
    "structure": "A compact toolbar above the canvas, grouped into: Add, Arrange, AI Assist, Output.",
    "recommended_controls": [
      "Add: DropdownMenu (Add from writing, Write new section)",
      "Arrange: Button (AI-suggest order), Button (AI-write transitions)",
      "Edit: Button (Rewrite page text), Layout picker (ToggleGroup)",
      "Output: Button (Download PDF), Button (Generate/Update book)"
    ],
    "layout_picker": {
      "component": "ToggleGroup (single)",
      "icons": "lucide-react icons for layout types",
      "data_testid": "book-builder-layout-picker"
    }
  },
  "motion_and_microinteractions": {
    "principles": [
      "Prefer opacity/box-shadow/color transitions; avoid large transforms that fight dnd-kit.",
      "Use 150-240ms durations for hover/focus; 280-420ms for panel open/close.",
      "Respect prefers-reduced-motion: disable non-essential animations."
    ],
    "specifics": {
      "tray_open": "Sheet/Drawer uses default Radix motion; keep it.",
      "drop_target": "On drag over image slot: show ring + subtle background tint using accent mix.",
      "saved_pill": "Brief background pulse when switching to Saved."
    }
  },
  "accessibility": {
    "requirements": [
      "All buttons/inputs have visible focus ring (use focus-visible ring tokens).",
      "Filmstrip thumbnails must be keyboard navigable (tab) and announce page number/title.",
      "Drag-and-drop must have non-drag alternative: Move up/down buttons in thumbnail context menu.",
      "Ensure contrast: text uses theme.text; muted uses theme.muted but never below readable threshold."
    ],
    "aria": {
      "photos_tray": "Dropzone should have aria-label='Upload photos' and announce upload progress.",
      "saved_state": "Use aria-live='polite' on the saved indicator container so screen readers hear 'Saving'/'Saved'."
    }
  },
  "image_urls": {
    "note": "No external stock images required for this editor redesign. User photos + AI illustrations are the content. If you need placeholders, use neutral SVG placeholders generated inline (no new hues).",
    "placeholders": [
      {
        "category": "empty-state",
        "description": "Inline SVG icon (camera/photo) using currentColor; no external URL."
      }
    ]
  },
  "instructions_to_main_agent": [
    "Do NOT change studio theme definitions. Read theme tokens from ThemedStudioShell props and set CSS vars on Book Builder root.",
    "Implement open-book spread illusion as a purely presentational wrapper around the existing single-page editor: active page panel + decorative ghost panel + gutter shadow.",
    "Add Photos tray: store uploaded images (backend/storage) and expose list to UI; allow click-to-apply and drag-to-apply onto the page image slot.",
    "Add visible save status near title: Saving\u2026 / Saved / Error with retry. Hook into existing autosave state.",
    "Keep mobile behavior: filmstrip becomes horizontal ScrollArea; Photos tray becomes bottom Sheet/Drawer.",
    "Use shadcn components only; implement new components in .js files.",
    "Add data-testid to: topbar buttons, save indicator, filmstrip container + thumbnails, layout picker, photos tray open button, upload input, thumbnails, apply/replace actions, dialogs."
  ],
  "appendix_general_ui_ux_design_guidelines": "<General UI UX Design Guidelines>  \n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`\ud83e\udd16\ud83e\udde0\ud83d\udcad\ud83d\udca1\ud83d\udd2e\ud83c\udfaf\ud83d\udcda\ud83c\udfad\ud83c\udfac\ud83c\udfaa\ud83c\udf89\ud83c\udf8a\ud83c\udf81\ud83c\udf80\ud83c\udf82\ud83c\udf70\ud83c\udf88\ud83c\udfa8\ud83c\udfb0\ud83d\udcb0\ud83d\udcb5\ud83d\udcb3\ud83c\udfe6\ud83d\udc8e\ud83e\ude99\ud83d\udcb8\ud83e\udd11\ud83d\udcca\ud83d\udcc8\ud83d\udcc9\ud83d\udcb9\ud83d\udd22\ud83c\udfc6\ud83e\udd47 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    \u2022 Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   \u2022 Section backgrounds (not content backgrounds)\n   \u2022 Hero section header content. Eg: dark to light to dark color\n   \u2022 Decorative overlays and accent elements only\n   \u2022 Hero section with 2-3 mild color\n   \u2022 Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black\u2013white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2\u20134 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
