{
  "scope": {
    "studio": "selfimprovement",
    "change_type": "visual/color-only",
    "files_in_scope": [
      "/app/frontend/src/lib/studio-themes.js"
    ],
    "files_out_of_scope": [
      "any other studio themes",
      "/app/frontend/src/components/ThemedStudioShell.js (no changes required)"
    ]
  },
  "design_intent": {
    "problem": "Self Improvement studio reads too monochromatically brown/earthy (terracotta/copper/rust + sage/olive). User wants a genuine accent pop that offsets the brownish tone without breaking the warm, honest, human mood.",
    "solution": "Introduce a consistent cool 'pop' accent family: deep ocean-teal → peacock → soft cyan, tuned per sub-studio. This hue family complements terracotta (opposite-ish on the wheel), feels premium/editorial (not playful), and works in both dark and light modes with strong contrast.",
    "why_not_purple": "App already uses purple heavily in Tarot/Writing; Self Improvement should stay distinct."
  },
  "global_pop_accent_family": {
    "name": "Ocean Teal Pop",
    "base_hex": "#1D8A8A",
    "light_mode_variant": "#0F766E",
    "dark_mode_variant": "#22C7C7",
    "usage": {
      "primary": "Keep existing terracotta/rust as accent (primary).",
      "secondary": "Replace/shift accent2 to teal-pop per sub-theme.",
      "notes": "This is intentionally not one identical hex everywhere; each sub-studio gets a tuned teal shade to preserve differentiation while still reading as one cohesive family."
    }
  },
  "theme_updates_hex_by_slug": {
    "selfimprovement": {
      "accent": "#C17A54",
      "accent2": "#2AA6A1",
      "rationale": "Hub needs the clearest 'not-brown' counterpoint. A medium peacock-teal keeps warmth (slightly green-leaning) while cutting the umber heaviness in dark mode."
    },
    "selfimprovement/overview": {
      "accent": "#A8552F",
      "accent2": "#0F766E",
      "rationale": "Overview is reflective/editorial on parchment; a deep sea-teal reads like 'ink' and gives crisp CTA contrast against warm paper without feeling neon."
    },
    "selfimprovement/redflags": {
      "accent": "#C2542F",
      "accent2": "#1B7C8A",
      "rationale": "Red Flags is serious/ember. Use a cooler, slightly bluer teal to feel clinical-precise (signal) without using cliché warning red/green."
    },
    "selfimprovement/no-sugarcoat": {
      "accent": "#C94F3A",
      "accent2": "#2BC4D6",
      "rationale": "This room is sharp/hard. A brighter cyan-teal adds 'cold truth' energy and makes the UI feel intentionally high-contrast rather than muddy."
    },
    "selfimprovement/encouragement": {
      "accent": "#D98A3D",
      "accent2": "#2A9D8F",
      "rationale": "Daily Encouragement is buttery and optimistic; a softer green-teal feels fresh (morning air) and pairs gently with honey/amber."
    },
    "selfimprovement/better": {
      "accent": "#B5794A",
      "accent2": "#1F9AA0",
      "rationale": "Better Me is structured/role-based. A balanced teal (not too blue, not too green) reads as 'systems + clarity' against dark oak surfaces."
    },
    "selfimprovement/resources": {
      "accent": "#4F7A63",
      "accent2": "#0E7490",
      "rationale": "Resources already leans sage; shift the counter-accent to a teal-blue so it stops feeling like more olive. Keeps the library/archive vibe."
    },
    "selfimprovement/timeline": {
      "accent": "#8A6A45",
      "accent2": "#2AA6A1",
      "rationale": "Timeline needs a 'progress line' color that pops on dark surfaces. Reuse the hub peacock-teal for continuity and chart legibility."
    },
    "selfimprovement/gtky": {
      "accent": "#B5735A",
      "accent2": "#1B8F9B",
      "rationale": "Getting to Know You is sepia/relationship memory. A slightly bluer teal feels like 'clarity' and avoids competing with the nostalgic warmth."
    }
  },
  "implementation_notes_for_studio-themes_js": {
    "what_to_change": [
      "Only update the 9 selfimprovement* entries' accent2 values (and keep accent as-is).",
      "Do not change surfaces/text/muted/border/bg unless you later decide contrast needs minor tuning.",
      "Keep gradients as-is; the request is accent pop, not background overhaul."
    ],
    "contrast_guidance": {
      "dark_mode": "Teal accents above are bright enough to read on #0c0b0a–#170f0c surfaces; if any button text becomes low-contrast, set button text to theme.text (already light) and keep teal as background/border only.",
      "light_mode": "Deep teal inks (#0F766E/#0E7490) maintain readable contrast on parchment surfaces (#f3e9df/#fdf3e4/#eef2ec)."
    },
    "where_pop_should_show": [
      "Secondary buttons (outline/ghost), badges, small rules/dividers, icon strokes, focus rings.",
      "Avoid using teal as large background fills; keep it as accent to respect gradient/coverage rules."
    ]
  },
  "component_path": {
    "existing_shell": "/app/frontend/src/components/ThemedStudioShell.js",
    "theme_registry": "/app/frontend/src/lib/studio-themes.js",
    "ui_primitives_reference": "/app/frontend/src/components/ui/* (shadcn)"
  },
  "instructions_to_main_agent": [
    "Edit /app/frontend/src/lib/studio-themes.js: for each of the 9 slugs listed, replace only accent2 with the provided hex.",
    "Do not touch any other studio theme entries.",
    "After change, quickly sanity-check: (1) header pills (Back/PDF/Library) still readable, (2) magical-btn gradient doesn't become too saturated; if it does, consider using accent for magical-btn and use accent2 only for glow/shadow (but that would be in ThemedStudioShell.js and is out of scope unless needed).",
    "No new components/pages. Keep JS (not TSX)."
  ],
  "appendix_general_ui_ux_design_guidelines": "<General UI UX Design Guidelines>  \n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
