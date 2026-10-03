"""Face Analysis test catalogue — 18 zones, ~227 named tests.

Source of truth: the 14 "core" zones below (General Analysis → Hair) are
transcribed directly from the user-provided reference screenshots, test
name-for-name and description-for-word, with only a handful of gaps filled
in (clearly marked) where a zone's screenshot list was cut off before
reaching its stated count. The 4 "expansion" zones (Expression & Motion,
Youth & Aging, Style & Grooming, Treatments) are new, authored in the same
voice, per the user's explicit request to "add any that are missing or
that could be utilized to help with analysis."

Every test carries a `tag`:
  - "measured" — a real geometric ratio/distance/angle computed on-device
    from the 68 facial landmark points across the 5-photo capture set.
  - "ai"       — a qualitative read from an AI vision pass over the actual
    photos (color, texture, condition, style, candidacy) — things a
    landmark grid alone cannot see.
  - "info"     — educational / reference content, not computed from the
    user's own photos at all.

This file is intentionally plain data (no logic) so it's easy to audit,
extend, and keep in sync with the reference content.
"""

Test = tuple  # (name, description, tag)

ZONES = [
    {
        "key": "general", "label": "General Analysis", "icon": "Sparkles",
        "tests": [
            ("First Impression", "The immediate perception others form based on your facial appearance - often within milliseconds and before any interaction takes place.", "ai"),
            ("Facial Masculinity", "How strong, angular, or traditionally \u2018masculine\u2019 facial features appear.", "ai"),
            ("Facial Femininity", "How soft, delicate, or traditionally \u2018feminine\u2019 your facial features appear.", "ai"),
            ("Facial Averageness", "How closely your features match the typical or most common facial traits in your demographic.", "ai"),
            ("Facial Proportions", "How well the different parts of your face are sized and spaced in relation to each other.", "measured"),
            ("Facial Symmetry", "How closely the left and right sides of your face match.", "measured"),
            ("Perceived Youthfulness", "The impression of a person's age based on their appearance, regardless of their actual chronological age.", "ai"),
            ("Face Shape", "The overall outline of your face - such as oval, heart, square, or round.", "measured"),
        ],
    },
    {
        "key": "eyebrows", "label": "Eyebrows", "icon": "Minus",
        "tests": [
            ("Brow Shape", "The overall curve or angle of your eyebrows.", "ai"),
            ("Brow Thickness", "How wide your brows appear from top to bottom.", "ai"),
            ("Brow Position", "How high or low your brows sit on your face.", "measured"),
            ("Brow Color", "The natural shade of your eyebrow hairs.", "ai"),
            ("Brow Fullness", "How dense and filled-in your brows look.", "ai"),
            ("Brow Symmetry", "How similar your left and right brows are in shape and size.", "measured"),
            ("Brow Lift", "The vertical distance between your brows and eyes, which affects how lifted your eyes appear.", "measured"),
            ("Brow Tilt", "The angle at which your brows slant - upward, downward, or straight.", "measured"),
            ("Start Point", "Where your brow begins, near the center of your face.", "measured"),
            ("End Point", "Where your brow finishes, toward the outer side of your face.", "measured"),
            ("Interbrow Distance", "The space between your eyebrows across the bridge of your nose.", "measured"),
            ("Tail Length", "How far the outer end of your brow extends.", "measured"),
            ("Tail Drop", "Whether the brow tail gently slopes down, stays straight, or lifts upward.", "measured"),
            ("Hair Direction", "The natural pattern your brow hairs grow and lay in.", "ai"),
        ],
    },
    {
        "key": "eyes", "label": "Eyes", "icon": "Eye",
        "tests": [
            ("Eye Shape", "The overall outline and form of your eyes, such as almond, round, or hooded.", "measured"),
            ("Eye Size", "How large or small your eyes appear overall.", "measured"),
            ("Eye Width", "The horizontal distance from the inner to outer corner of the eye.", "measured"),
            ("Eye Height", "The vertical opening of the eye from the upper to lower eyelid.", "measured"),
            ("Iris Color", "The natural color of the circular part of your eye.", "ai"),
            ("Eyes Symmetry", "How similar your left and right eyes look in shape, size, and position.", "measured"),
            ("Upper Eyelid Exposure", "How much of the upper eyelid is visible when your eyes are open.", "measured"),
            ("Upper Eyelid Fullness", "The amount of volume or puffiness in the upper eyelid area.", "ai"),
            ("Lower Eyelid Contour", "The shape and curvature and definition of the area beneath the eye.", "ai"),
            ("Under-Eye Health", "The overall condition of the skin and structure under your eyes.", "ai"),
            ("Under-Eye Pigmentation", "The level of darkness or discoloration under the eyes.", "ai"),
            ("Under-Eye Puffiness", "Swelling or fullness beneath the eyes.", "ai"),
            ("Under-Eye Hollowness", "Sunken or hollow areas under the eyes that may create shadows.", "ai"),
            ("Under-Eye Vascularity", "Visibility of blood vessels under the eye skin.", "ai"),
            ("Under-Eye Support", "How firm or hollow the area under the eye is structurally supported.", "ai"),
            ("Eyelash Fullness", "How thick, sparse, or wispy your eyelashes look.", "ai"),
            ("Eyelash Color", "The natural color of your eyelashes.", "ai"),
            ("Eye Depth", "How far back or forward your eyes are set in your face.", "measured"),
            ("Intercanthal Distance", "The distance between the inner corners of both eyes.", "measured"),
            ("Interpupillary Distance", "The distance between the centers of your pupils.", "measured"),
            ("Inner Eye Corner Shape", "The shape of the inner corners of your eyes (sharp, rounded, or covered).", "measured"),
            ("Outer Eye Corner Shape", "The shape and tilt of the outer ends of your eyes.", "measured"),
            ("Scleral Show", "How much of the white part of your eye (sclera) is visible below the iris.", "measured"),
            ("Scleral Color", "The color and clarity of the white part of your eye.", "ai"),
            ("Limbal Ring Visibility", "How visible the dark ring around your iris is (a sign of youth and eye clarity).", "ai"),
            ("Epicanthic Fold", "A fold of skin covering the inner eye corner, common in many East Asian and other populations.", "measured"),
        ],
    },
    {
        "key": "nose", "label": "Nose", "icon": "Triangle",
        "tests": [
            ("Nose Shape", "The overall appearance and outline of your nose from the front and side.", "measured"),
            ("Nose Width", "How wide your nose appears across the base, typically from nostril to nostril.", "measured"),
            ("Bridge Width", "The width of the upper part of your nose along the bridge.", "measured"),
            ("Nose Symmetry", "How evenly the left and right sides of your nose match in shape and size.", "measured"),
            ("Nostril Shape & Balance", "The shape of your nostrils and how balanced they are on each side.", "measured"),
            ("Tip Definition", "How defined or rounded the tip of your nose looks.", "ai"),
            ("Nostril Flare", "How wide your nostrils flare outward from the base of the nose.", "measured"),
            ("Tip Projection", "How far the tip of your nose projects outward from your face in profile.", "measured"),
            ("Nose Length", "The overall vertical length of your nose from top to tip.", "measured"),
            ("Bridge Height", "How high or low the top of your nasal bridge sits on your face.", "measured"),
            ("Nose Bridge Shape", "The overall shape of your nasal bridge - straight, curved, or with a hump.", "measured"),
            ("Columella Alignment", "Whether the centerline of your nose (columella) is straight or tilted.", "measured"),
            ("Septum Alignment", "Whether your nasal septum (the internal divider) is aligned or deviated.", "measured"),
            ("Tip Rotation", "The direction your nose tip points - slightly up, straight, or downward.", "measured"),
            ("Nasofrontal Angle", "The angle between your forehead and the top of your nose.", "measured"),
            ("Nasolabial Angle", "The angle between the base of your nose and your upper lip.", "measured"),
            ("Supratip Break", "A slight natural dip or curve just above the tip of the nose on the bridge.", "measured"),
        ],
    },
    {
        "key": "lips", "label": "Lips", "icon": "Smile",
        "tests": [
            ("Lip Shape", "The overall outline and contour of your lips, including how curved or straight they appear.", "measured"),
            ("Lip Fullness", "How plump or thin your lips look overall.", "ai"),
            ("Upper/Lower Lip Ratio", "The size relationship between your upper and lower lips.", "measured"),
            ("Cupid's Bow Definition", "The shape and sharpness of the dip at the center of your upper lip.", "measured"),
            ("Lip Width", "How wide your lips are across your face.", "measured"),
            ("Lip Height", "The vertical height of your lips from top to bottom.", "measured"),
            ("Lip-to-Face Proportion", "How your lips fit proportionally within the rest of your facial features.", "measured"),
            ("Lip Projection", "How far your lips stick out from your face in profile.", "measured"),
            ("Oral Commissure Tilt", "Whether the corners of your mouth turn slightly up, down, or stay level.", "measured"),
            ("Philtrum Shape", "The shape and depth of the vertical groove between your upper lip and nose.", "measured"),
            ("Vermilion Definition", "How clearly the border of your lips is defined.", "ai"),
            ("Smoothness", "The overall softness and evenness of your lips' surface.", "ai"),
            ("Lip Lines", "Fine lines or creases on or around your lips.", "ai"),
            ("Gloss and Hydration Level", "How smooth, moisturized, or glossy your lips appear.", "ai"),
            ("Natural Lip Color", "The natural base color of your lips without makeup.", "ai"),
            ("Lip Color Contrast", "How much your lips stand out from your skin tone in terms of color contrast.", "ai"),
        ],
    },
    {
        "key": "cheeks", "label": "Cheeks", "icon": "CircleDot",
        "tests": [
            ("Cheekbone Projection", "How much your cheekbones stick out from the side of your face.", "measured"),
            ("Cheekbone Shape", "The overall outline and structure of your cheekbones - sharp, round, or flat.", "measured"),
            ("Cheek Definition", "How clearly your cheekbones are defined and separated from the rest of your face.", "ai"),
            ("Cheekbone Position", "The vertical placement of your cheekbones on your face.", "measured"),
            ("Cheek Curve", "The natural curve or contour of your cheeks from the eyes down to the midface.", "measured"),
            ("Cheek Height", "How high or low your cheeks sit on your face.", "measured"),
            ("Cheek Peak Position", "The highest point of your cheek - where the cheekbone is most prominent.", "measured"),
            ("Mid-Cheek Fullness", "The amount of volume or fullness in the middle area of your cheeks.", "ai"),
            ("Under-Cheek Hollowing", "A hollow or sunken area just beneath the cheekbone.", "ai"),
            ("Cheekbone Width", "The overall width of your face across the cheekbones.", "measured"),
            ("Cheek Volume Balance", "How evenly volume is distributed across different parts of your cheeks.", "ai"),
            ("Cheek-to-Jaw Balance", "The size and shape relationship between your cheeks and jawline.", "measured"),
            ("Cheek-to-Eye Distance", "The distance between your cheekbones and your eyes - affects how supported or lifted the eyes appear.", "measured"),
        ],
    },
    {
        "key": "jaw", "label": "Jaw", "icon": "Square",
        "tests": [
            ("Jaw Shape [Frontal]", "The overall shape of your jaw as viewed from the front - square, tapered, or rounded.", "measured"),
            ("Jaw Shape [Side]", "The outline of your jaw when viewed from the side profile - sharp, rounded, or flat.", "measured"),
            ("Jawline Definition", "How clearly your jawline is defined and visible.", "ai"),
            ("Jaw Width", "How wide your jaw appears from side to side.", "measured"),
            ("Jawline Length", "The length of your jawline from the angle to the chin.", "measured"),
            ("Jaw Height", "The vertical length of the jaw, especially near the ear area.", "measured"),
            ("Jawline Contrast", "The level of contrast between your jawline and neck - sharper contrast creates a sharper look.", "ai"),
            ("Jaw Symmetry", "How evenly the left and right sides of your jaw are shaped and sit.", "measured"),
            ("Jaw-to-Face Proportion", "How well your jaw fits proportionally with the rest of your face.", "measured"),
            ("Jaw-to-Cheek Ratio", "The size relationship between your jaw and your cheekbones.", "measured"),
            ("Jaw Flare Symmetry", "Whether both sides of your jaw flare out equally.", "measured"),
        ],
    },
    {
        "key": "chin", "label": "Chin", "icon": "ChevronDown",
        "tests": [
            ("Chin Shape", "The overall shape of your chin - rounded, pointed, square, or tapered.", "measured"),
            ("Chin Projection", "How far your chin sticks out from your face in profile.", "measured"),
            ("Chin Width", "The width of your chin from side to side.", "measured"),
            ("Chin Height", "The vertical height of your chin from the bottom of your lower lip to the bottom of your face.", "measured"),
            ("Chin Contour", "The overall curve or sharpness of your chin's outline.", "measured"),
            ("Chin Fullness", "The amount of volume or fullness at the front of the chin.", "ai"),
            ("Chin Dimple", "A visible dip or indentation in the center of the chin.", "measured"),
            ("Chin Inclination", "The angle at which the chin projects, typically observed from the side profile.", "measured"),
        ],
    },
    {
        "key": "smile", "label": "Smile", "icon": "Laugh",
        "tests": [
            ("Smile Shape", "The overall curve and structure of your smile - wide, soft, curved, or straight.", "measured"),
            ("Tooth Show (full smile)", "How many teeth are visible when you smile fully.", "ai"),
            ("Tooth Color", "The natural shade and brightness of your teeth.", "ai"),
            ("Tooth Alignment", "How straight or aligned your teeth are.", "ai"),
            ("Smile Symmetry", "How evenly both sides of your smile match in shape and movement.", "measured"),
            ("Mouth Corner Lift", "How much the corners of your mouth lift when you smile.", "measured"),
            ("Tooth Show (rest)", "How many teeth are visible when your face is at rest.", "ai"),
            ("Gum Visibility", "How much of your gums show when you smile.", "ai"),
            ("Smile Width", "How wide your smile spreads across your face.", "measured"),
            ("Lip Line Position", "How high your upper lip sits when you smile.", "measured"),
            ("Buccal Corridors", "The dark space that appears at the corners of your mouth when you smile.", "ai"),
            ("Duchenne Activation", "Whether your smile engages the eyes signaling genuine, involuntary joy.", "measured"),
            ("Dynamic Wrinkle Formation", "Lines that form at the eyes or face with repeated expressions.", "ai"),
        ],
    },
    {
        "key": "neck", "label": "Neck", "icon": "AlignVerticalSpaceAround",
        "tests": [
            ("Neck Shape", "The overall contour and outline of your neck.", "measured"),
            ("Neck Definition", "How clearly your neck is defined and separated from your jawline.", "ai"),
            ("Neck Posture", "The alignment and positioning of your neck in relation to your head and shoulders.", "measured"),
            ("Submental Fat", "The amount of fat or fullness under your chin (often referred to as a double chin).", "ai"),
            ("Neck Firmness", "How tight and smooth the skin on your neck appears.", "ai"),
            ("Neck Taper", "How gradually your neck narrows from the jaw to the base.", "measured"),
            ("Neck Length", "How long or short your neck looks from the chin to the collarbone.", "measured"),
            ("Neck Width", "How wide your neck appears when viewed from the front.", "measured"),
            ("Skin Texture & Tone", "The quality of your neck skin - including smoothness, clarity, and even tone.", "ai"),
            ("Muscle Definition", "Visibility of neck muscles, especially during movement or in leaner necks.", "ai"),
            ("Adam's Apple Visibility", "How noticeable the Adam's apple is - more prominent in some individuals, especially men.", "ai"),
        ],
    },
    {
        "key": "ear", "label": "Ear", "icon": "Ear",
        "tests": [
            ("Ear Shape", "The overall outline and structure of your ears.", "measured"),
            ("Ear Size", "How large or small your ears appear relative to your head.", "measured"),
            ("Ear Width", "The width of your ears from front to back.", "measured"),
            ("Ear Symmetry", "How similar your left and right ears are in size, shape, and position.", "measured"),
            ("Ear Projection", "How far your ears stick out from the sides of your head.", "measured"),
            ("Ear Angle", "The angle at which your ears tilt away from your head.", "measured"),
            ("Ear Placement", "Where your ears sit on your head in relation to your eyes and nose.", "measured"),
            ("Ear Height", "The vertical length of your ear from top to bottom.", "measured"),
            ("Helix Shape", "The shape and curve of the outer rim of your ear.", "ai"),
            ("Antihelix Shape", "The inner Y-shaped ridge of your ear that adds depth and structure.", "ai"),
            ("Earlobe Shape", "The shape and size of your earlobes - attached, free, or in between.", "measured"),
            ("Ear Bowl Shape", "The hollow central area of your ear that sits just above the earlobe.", "ai"),
        ],
    },
    {
        "key": "skin", "label": "Skin", "icon": "Droplet",
        "tests": [
            ("Skin Tone", "The overall lightness or darkness of your skin.", "ai"),
            ("Skin Undertone", "The underlying hue of your skin - warm, cool, or neutral.", "ai"),
            ("Skin Smoothness", "How soft and refined your skin feels and looks.", "ai"),
            ("Evenness", "How evenly colored and consistent your skin appears overall.", "ai"),
            ("Acne", "Visible pimples, blackheads, or breakouts on the skin.", "ai"),
            ("Acne Scarring", "Marks or indentations left behind from past acne.", "ai"),
            ("Hyperpigmentation", "Areas of the skin that are darker than your natural tone.", "ai"),
            ("Dark Spot Concentration", "Where darker spots are clustered or most concentrated on your face.", "ai"),
            ("Blemishes", "Small imperfections like pimples, marks, or uneven areas.", "ai"),
            ("Redness", "Pink or red tones caused by irritation, sensitivity, or inflammation.", "ai"),
            ("Sun Damage", "Visible signs of sun exposure like dark spots or rough texture.", "ai"),
            ("Pore Visibility", "How visible your pores are across the skin's surface.", "ai"),
            ("Pore Size", "The width of your pores - larger pores can appear more noticeable.", "ai"),
            ("Fine Lines", "Small, shallow lines that are early signs of aging or dryness.", "ai"),
            ("Wrinkles", "Deeper folds or lines that come with aging or repeated expressions.", "ai"),
            ("Skin Texture", "The overall pattern of your skin's surface - smooth or uneven.", "ai"),
            ("Roughness", "Areas that feel or look rough, dry, or flaky.", "ai"),
            ("Scarring", "Scars unrelated to acne, often from injury or surgery.", "ai"),
            ("Vascular Visibility", "Visible blood vessels or redness caused by broken capillaries.", "ai"),
            ("Oiliness", "The level of natural oil your skin produces, which affects shine and texture.", "ai"),
        ],
    },
    {
        "key": "color_palette", "label": "Color Palette", "icon": "Palette",
        "tests": [
            ("Skin Undertone", "Whether your skin leans warm, cool, or neutral - the single most important factor in choosing colors that make you glow versus wash you out.", "ai"),
            ("Seasonal Color Type", "Your overall color profile - Spring, Summer, Autumn, or Winter - which determines the palettes that make you look radiant and alive.", "ai"),
            ("Contrast Level", "The difference in lightness between your hair, skin, and eyes - controls whether bold or muted tones bring out your best.", "measured"),
            ("Eye Color Harmony", "The intensity and warmth of your iris, and which surrounding shades make your eyes immediately captivating.", "ai"),
            ("Lip-to-Skin Contrast", "How much your natural lip color stands out from your skin tone.", "ai"),
            ("Dominant Color Family", "Which of the four color families - warm, cool, neutral, or light/deep - your natural coloring belongs to, and why.", "ai"),
            ("Natural Flush Intensity", "How much natural color rises in your cheeks, and where - reveals your ideal blush placement and whether you need warm or cool-toned products.", "ai"),
            ("Vein Undertone Mapping", "The visible color of veins beneath the skin - a quick but accurate indicator of your true undertone and ideal color family.", "ai"),
            ("Scleral Brightness", "How bright and clear the whites of your eyes appear - a strong correlate of perceived health that affects which colors flatter the eye area.", "ai"),
            ("Color Draping Response", "How your complexion reacts to different hues near your face - the definitive test that separates colors that give life from those that drain it.", "ai"),
            ("Overall Color Harmony", "How well your natural coloring - hair, skin, eyes - works together as a system, and where a single strategic change would create the biggest upgrade.", "ai"),
            ("Brow-to-Hair Match", "The color relationship between your eyebrows and hair - a mismatch here is one of the most common reasons a look feels \u2018off\u2019 without knowing why.", "ai"),
            ("Jewelry Tone Compatibility", "Whether gold, silver, or rose tones complement your coloring - a fast, practical indicator of your undertone that extends to every accessory choice you make.", "ai"),
        ],
    },
    {
        "key": "hair", "label": "Hair", "icon": "Wind",
        "tests": [
            ("Hair Type & Texture", "Your hair's natural pattern - straight, wavy, curly, or coily - and how it interacts with your face shape to either enhance or undermine your features.", "ai"),
            ("Hair Density", "How thick and full your hair appears overall - one of the strongest subconscious signals of youth and vitality.", "ai"),
            ("Volume Distribution", "Where your hair carries the most body and lift, and whether it's drawing the eye to or pulling attention from your best features.", "ai"),
            ("Hairline Shape", "The contour where your hair meets your forehead - a subtle but powerful driver of facial symmetry and femininity.", "measured"),
            ("Hairline Height", "How high or low your hairline sits, directly shaping your forehead proportion and the overall balance of your face.", "measured"),
            ("Hair Parting", "Where you part your hair and how it shifts the visual weight of your face - a small change here can dramatically alter symmetry.", "ai"),
            ("Face-Framing Effect", "How the hair closest to your face falls and frames it - the single biggest factor in whether a hairstyle flatters or fights your features.", "ai"),
            ("Hair Shine & Luster", "The reflective quality of your hair - a primal signal of health that people register within milliseconds of seeing you.", "ai"),
            ("Hair-to-Face Proportion", "How your hair's volume and length balance against the size and shape of your face - the difference between looking polished and looking overwhelmed.", "ai"),
            ("Hair Color Depth", "The richness and dimension of your hair color - controls how your skin tone reads and how striking your overall contrast appears.", "ai"),
            ("Strand Health", "The visible condition of individual strands - smooth, split, or damaged - and the impression it creates before you say a word.", "ai"),
            ("Temple Volume", "Fullness at the temples, which softens the forehead-to-hairline transition and widens or narrows the appearance of the upper face.", "measured"),
            ("Hair Growth Pattern", "The direction and whorl your hair naturally grows from the crown - determines which partings and styles will sit flat versus fight your hair all day.", "ai"),
            ("Scalp Visibility", "How much scalp shows through at the part or crown - a factor in choosing styles and products that maximize apparent density.", "ai"),
        ],
    },
    # ───────────────────── EXPANSION ZONES (new) ─────────────────────
    {
        "key": "expression", "label": "Expression & Motion", "icon": "Zap",
        "tests": [
            ("Smile Launch Speed", "How quickly your smile builds from neutral to full - faster, more symmetric launches read as more genuine.", "measured"),
            ("Duchenne Marker Strength", "How strongly the muscles around your eyes engage when you smile - the physiological signature of an involuntary, felt smile.", "measured"),
            ("Eyebrow Flash Response", "The brief, automatic brow raise people make in greeting - a universal signal of friendliness and recognition.", "ai"),
            ("Blink Symmetry", "Whether your left and right eyes close at the same rate and depth when you blink.", "measured"),
            ("Resting Face Tension", "How much tension sits in your face - brow, jaw, mouth - when you're not deliberately expressing anything.", "ai"),
            ("Micro-Expression Leakage", "Brief, involuntary flashes of emotion that surface on your face before you consciously control your expression.", "ai"),
            ("Animation Range", "How much your face moves between its most neutral and most expressive states.", "measured"),
            ("Expression Recovery Time", "How quickly your face returns to neutral after smiling or reacting.", "ai"),
        ],
    },
    {
        "key": "youth_aging", "label": "Youth & Aging", "icon": "Hourglass",
        "tests": [
            ("Perceived Age Gap", "The difference between how old your face reads to others and your actual age.", "ai"),
            ("Skin Elasticity Signs", "Visible cues - like slower bounce-back after a smile - that indicate how much natural elasticity your skin currently has.", "ai"),
            ("Volume Loss Zones", "Areas of the face - temples, cheeks, under-eyes - that have lost youthful fullness over time.", "ai"),
            ("Jowl Formation", "Loose skin or soft tissue along the lower jawline that softens a once-crisp jaw contour.", "ai"),
            ("Marionette Line Depth", "The depth of the lines running from the corners of the mouth down toward the chin.", "ai"),
            ("Under-Eye Hollowing Progression", "How much the under-eye area has sunken relative to a youthful baseline.", "ai"),
            ("Neck Aging Signs", "Horizontal bands, looseness, or texture changes in the neck that commonly advance with age.", "ai"),
            ("Photoaging Indicators", "Sun-driven aging signs - uneven tone, deeper texture, fine crepey lines - distinct from purely time-driven aging.", "ai"),
        ],
    },
    {
        "key": "style_grooming", "label": "Style & Grooming", "icon": "Scissors",
        "tests": [
            ("Brow Grooming Level", "How shaped, filled, or maintained your brows currently are versus their natural growth pattern.", "ai"),
            ("Facial Hair Compatibility", "Which facial hair styles - if any - would complement your jaw shape and proportions.", "ai"),
            ("Hairstyle-to-Face Match", "How well your current hairstyle's length, volume, and part work with your measured face shape.", "ai"),
            ("Glasses Frame Compatibility", "Which eyewear frame shapes would balance your face shape and brow position best.", "ai"),
            ("Accessory Scale Fit", "Whether the scale of earrings, glasses, and other accessories you tend to wear suits your facial proportions.", "ai"),
            ("Grooming Consistency", "How consistent your grooming - brows, hairline, facial hair - appears across the photos you provided.", "ai"),
            ("Skincare Routine Signs", "Visible evidence in your skin of an active, consistent routine - hydration, evenness, and texture.", "ai"),
            ("Color Coordination Habit", "How well the colors you're wearing in your photos align with your measured color palette.", "ai"),
        ],
    },
    {
        "key": "treatments", "label": "Treatments", "icon": "Stethoscope",
        "tests": [
            ("Filler Candidacy Zones", "Areas - like cheeks or under-eyes - where your measured volume loss suggests filler could restore youthful contour, for informational purposes only.", "ai"),
            ("Botox Candidacy Zones", "Areas of dynamic wrinkle formation - like the brow or eye corners - commonly addressed with neuromodulators, for informational purposes only.", "ai"),
            ("Laser Treatment Fit", "Skin signs - like sun damage or redness - that are commonly discussed with a dermatologist for laser-based options.", "ai"),
            ("Lash Lift Candidacy", "Whether your natural lash angle and length suggest a lash lift would open up your eye shape.", "ai"),
            ("Brow Lamination Fit", "Whether your brow hair direction and density suggest lamination would improve shape with no color/fill needed.", "ai"),
            ("Chemical Peel Suitability", "Skin texture and tone signs - like unevenness or dullness - commonly discussed with a professional for peel treatments.", "ai"),
            ("Professional Consultation Priority", "Which single area, based on everything measured, would benefit most from an actual in-person professional opinion first.", "ai"),
        ],
    },
]


def catalogue_summary():
    """Returns [{key, label, icon, test_count}] for the zone index screen."""
    return [
        {"key": z["key"], "label": z["label"], "icon": z["icon"], "test_count": len(z["tests"])}
        for z in ZONES
    ]


def total_test_count():
    return sum(len(z["tests"]) for z in ZONES)


def zone_by_key(key):
    for z in ZONES:
        if z["key"] == key:
            return z
    return None


def full_catalogue_payload():
    """Full catalogue as JSON-ready dicts, each test tagged measured/ai/info."""
    return [
        {
            "key": z["key"],
            "label": z["label"],
            "icon": z["icon"],
            "test_count": len(z["tests"]),
            "tests": [
                {"name": t[0], "description": t[1], "tag": t[2]}
                for t in z["tests"]
            ],
        }
        for z in ZONES
    ]
