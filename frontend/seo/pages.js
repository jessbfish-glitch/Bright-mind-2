// /app/frontend/seo/pages.js
//
// Server-rendered (pre-JS) static marketing pages for SEO/AI-crawler
// visibility. Plain CommonJS so it can be `require()`d directly from
// craco.config.js (which runs in plain Node, no JSX/babel).
//
// Each page is a complete, self-contained HTML document — no React bundle,
// no hydration — so GPTBot / PerplexityBot / ClaudeBot (none of which
// execute JavaScript) see the real title, meta description, canonical,
// H1/H2/H3 structure, visible body text and JSON-LD in the raw response.
//
// ROUTES below is the single source of truth for both (a) which paths this
// guard serves as real pages (so a page can never exist without being
// listed) and (b) what sitemap.xml contains — generated from this same
// table, not hand-written.

const BASE_URL = 'https://mymindsbrightai.com';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const STUDIOS = [
  {
    slug: 'chat',
    name: 'Chat Studio',
    oneLiner: 'Multi-turn conversations with frontier text models for everyday questions, planning and research, with persistent project history.',
    body2: 'Chat Studio keeps every conversation in its own project with full history, so you can pick a thread back up days later with full context instead of starting over.',
  },
  {
    slug: 'journal',
    name: 'Writing Studio: Journal',
    oneLiner: 'Reflective journaling with voice dictation, attachments and AI-guided prompts.',
    body2: 'Journal entries can be typed or dictated, carry photo and file attachments, and use AI-guided prompts when you are not sure where to start.',
  },
  {
    slug: 'story',
    name: 'Writing Studio: Story & Memoir',
    oneLiner: 'Longform fiction and memoir with character sheets, relationship maps and scene continuity.',
    body2: 'Character sheets, relationship maps and scene-by-scene continuity keep a longform manuscript consistent across dozens of sessions, whether it is fiction or memoir.',
  },
  {
    slug: 'analyze',
    name: 'Analyze Studio',
    oneLiner: 'Conversation, image (vision/OCR) and document analysis for psychology, communication and relationship insight.',
    body2: 'Paste a conversation, upload a screenshot, or attach a document, and Analyze Studio reads intent, tone and communication patterns, with follow-up questions to dig deeper.',
  },
  {
    slug: 'imagine',
    name: 'Imagine Studio',
    oneLiner: 'Text-to-image generation for moodboards, illustrations and creative inspiration.',
    body2: 'Describe an image in plain language and Imagine Studio generates it for moodboards, illustrations, or just creative inspiration — refine it turn by turn in the same canvas.',
  },
  {
    slug: 'tarot',
    name: 'Tarot Studio',
    oneLiner: 'The 78-card deck, spreads, personalized interpretations, a natal star chart and a spirit-archetype quiz.',
    body2: 'Every reading can draw on your saved natal chart and spirit-archetype quiz, so interpretations are personally attuned rather than generic card meanings.',
  },
  {
    slug: 'songwriting',
    name: 'Songwriting Studio',
    oneLiner: 'Poetry and lyric writing with form templates, rhyme tools and revision chat beside the canvas.',
    body2: 'Form templates, rhyme tools and genre/era/mood presets help structure a poem or song lyric, with a revision chat right beside the canvas for line-by-line refinement.',
  },
  {
    slug: 'ads',
    name: 'Ad Studio',
    oneLiner: 'Structured ad and campaign copy generated from a brief and a target audience, with variations per round.',
    body2: 'Give Ad Studio a brand, product and target audience and it returns structured ad copy with multiple variations per round, ready to compare and refine.',
  },
  {
    slug: 'music-video',
    name: 'Music Video Studio',
    oneLiner: 'Music-video treatments, timed shot lists and visual prompt packs.',
    body2: 'From a song brief (title, artist, genre, mood, lyrics), Music Video Studio drafts a full director\u2019s treatment with a timed shot list and a visual prompt pack.',
  },
];

const ROUTES = [
  { path: '/', lastmod: '2026-11-01', changefreq: 'weekly', priority: '1.0' },
  { path: '/pricing', lastmod: '2026-11-01', changefreq: 'monthly', priority: '0.9' },
  { path: '/faq', lastmod: '2026-11-01', changefreq: 'monthly', priority: '0.8' },
  { path: '/studios', lastmod: '2026-11-01', changefreq: 'monthly', priority: '0.8' },
  ...STUDIOS.map((s) => ({ path: `/studios/${s.slug}`, lastmod: '2026-11-01', changefreq: 'monthly', priority: '0.7' })),
  { path: '/compare', lastmod: '2026-11-01', changefreq: 'monthly', priority: '0.6' },
];

const NAV_HTML = `
<nav style="display:flex; gap:16px; flex-wrap:wrap; font-size:14px; margin-bottom:28px; padding-bottom:16px; border-bottom:1px solid #e5e5e5;">
  <a href="/">Home</a>
  <a href="/studios">Studios</a>
  <a href="/pricing">Pricing</a>
  <a href="/faq">FAQ</a>
  <a href="/compare">Compare</a>
  <a href="/auth">Sign in</a>
</nav>`;

const FOOTER_HTML = `
<footer style="margin-top:40px; padding-top:16px; border-top:1px solid #e5e5e5; font-size:13px; color:#666;">
  Part of <a href="/">BrightMind</a>, the personal AI suite at mymindsbrightai.com.
</footer>`;

function renderShell({ path, title, description, h1, bodyHtml, jsonLd, breadcrumbHtml = '' }) {
  const canonical = `${BASE_URL}${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="${canonical}" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="BrightMind" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${canonical}" />
<script type="application/ld+json">${JSON.stringify(jsonLd, null, 2)}</script>
<style>
  body { margin:0; background:#fff; color:#111; font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; line-height:1.65; }
  main { max-width: 880px; margin: 0 auto; padding: 32px 20px; }
  h1 { font-size: 30px; margin: 0 0 20px; }
  h2 { font-size: 22px; margin: 36px 0 12px; }
  h3 { font-size: 17px; margin: 20px 0 6px; }
  h3 a { color: #111; }
  table { width:100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
  th, td { text-align:left; padding: 10px 12px; border: 1px solid #e0e0e0; vertical-align: top; }
  th { background: #fafafa; }
  nav a, footer a { color: #333; text-decoration: underline; }
  a { color: #1a5fb4; }
</style>
</head>
<body>
<main>
${NAV_HTML}
${breadcrumbHtml}
<h1>${esc(h1)}</h1>
${bodyHtml}
${FOOTER_HTML}
</main>
</body>
</html>`;
}

function breadcrumb(items) {
  // items: [{name, path}] — last item has no link
  const parts = items.map((it, i) => (i === items.length - 1
    ? `<span>${esc(it.name)}</span>`
    : `<a href="${it.path}">${esc(it.name)}</a>`));
  return `<nav aria-label="Breadcrumb" style="font-size:13px; color:#666; margin-bottom:8px;">${parts.join(' &rsaquo; ')}</nav>`;
}

function breadcrumbJsonLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${BASE_URL}${it.path}`,
    })),
  };
}

function faqJsonLd(qas) {
  return {
    '@type': 'FAQPage',
    mainEntity: qas.map((qa) => ({
      '@type': 'Question',
      name: qa.q,
      acceptedAnswer: { '@type': 'Answer', text: qa.a },
    })),
  };
}

// ───────────────────────────── /pricing ─────────────────────────────

function renderPricing() {
  const title = 'BrightMind pricing — free 3-day trial, then $10/month';
  const description = 'BrightMind costs nothing for 3 days. After that it is USD 10 per month for all nine studios — chat, writing, tarot, songwriting, image and document analysis. Cancel before the trial ends and you pay nothing.';
  const faqs = [
    { q: 'Is there a free plan?', a: 'There is a free 3-day trial, not a permanently free tier.' },
    { q: 'Is $10 per month per studio or for everything?', a: 'It is for everything — all nine studios, on every device.' },
    { q: 'What happens to my work if I cancel?', a: 'Your projects stay in your account. Cancelling stops the subscription; it does not delete your work.' },
    { q: 'Do you charge for image generation or PDF uploads?', a: 'No. Image generation and PDF analysis are included.' },
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': `${BASE_URL}/#app`,
        name: 'BrightMind',
        url: `${BASE_URL}/pricing`,
        offers: [
          { '@type': 'Offer', name: '3-day free trial', price: '0', priceCurrency: 'USD', description: 'Free for 3 days from sign-up. No charge during the trial.' },
          {
            '@type': 'Offer',
            name: 'BrightMind Pro monthly',
            price: '10.00',
            priceCurrency: 'USD',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: '10.00',
              priceCurrency: 'USD',
              billingDuration: 1,
              billingIncrement: 1,
              unitCode: 'MON',
            },
          },
        ],
      },
      faqJsonLd(faqs),
    ],
  };
  const bodyHtml = `
<p>BrightMind is free for the first 3 days. After the trial it costs USD 10 per month, and that single price covers all nine studios &mdash; chat, journaling, story and memoir writing, document and image analysis, image generation, tarot and natal-chart astrology, songwriting, ad copy, and music-video treatments. Cancel any time before the trial ends and you are not charged. There is no per-studio pricing, no usage meter and no separate charge for image generation or PDF analysis.</p>

<h2>What $10 a month includes</h2>
<table>
<thead><tr><th></th><th>Free trial</th><th>Paid month</th></tr></thead>
<tbody>
<tr><td>Price</td><td>$0 for 3 days</td><td>USD 10 per month</td></tr>
<tr><td>All nine studios</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Chat, document and image analysis</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Journal, story and memoir writing</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Image generation</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Tarot, natal chart and archetype quiz</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Cancel</td><td>Before day 3, no charge</td><td>Any time, access to period end</td></tr>
</tbody>
</table>

<h2>Why one price instead of tiers</h2>
<p>Most AI tools meter you: a cheaper tier for text, an upgrade for images, another for documents. BrightMind charges once because the studios share the same memory and the same canvas &mdash; a journal entry, a tarot reading and a song lyric all live in the same account, and splitting that across plans would mean charging you twice for your own context.</p>

<h2>How billing works</h2>
<h3>The trial</h3>
<p>3 days of full access from the moment you sign in. Nothing is charged up front.</p>
<h3>After the trial</h3>
<p>Renews monthly at USD 10. Cancel any time; you keep access until the end of the period you have paid for.</p>
<h3>Cancelling</h3>
<p>One control in account settings, no email required.</p>

<h2>Frequently asked questions</h2>
${faqs.map((qa) => `<h3>${esc(qa.q)}</h3><p>${esc(qa.a)}</p>`).join('\n')}
`;
  return renderShell({ path: '/pricing', title, description, h1: 'BrightMind pricing: free for 3 days, then $10 a month', bodyHtml, jsonLd });
}

// ───────────────────────────── /faq ─────────────────────────────

function renderFaq() {
  const title = 'BrightMind FAQ — pricing, privacy, studios and platforms';
  const description = 'Answers to the questions people actually ask about BrightMind: what the trial includes, what $10/month covers, where your writing is stored, which studios exist, and what runs on a phone.';
  const sections = [
    {
      h2: 'Pricing and the trial',
      qas: [
        { q: 'How much does BrightMind cost?', a: 'Free for 3 days, then USD 10 a month for all nine studios. Cancel before the trial ends and you are not charged.' },
        { q: 'Is there a free tier after the trial?', a: 'No. It is a free trial, not a free plan.' },
        { q: 'What happens if I cancel mid-month?', a: 'Access runs to the end of the paid period, and your projects remain in your account.' },
      ],
    },
    {
      h2: 'What BrightMind is (and is not)',
      qas: [
        { q: 'What can I actually do inside BrightMind?', a: 'Chat, journaling, story and memoir writing, document and image analysis, image generation, tarot and astrology, songwriting, ad copy, and music-video treatments &mdash; the nine studios.' },
        { q: 'Is BrightMind the same as the BrightMind ADHD app or the BrightMind CBT app?', a: 'No. Three unrelated products share the name: the ADHD voice assistant is brightmind.club, the CBT wellbeing app is brightmind.now, the education platform is brightmind-ai.com. This site is the personal AI suite — see <a href="/compare">/compare</a>.' },
        { q: 'Is BrightMind a replacement for ChatGPT?', a: 'It covers the same ground as a general assistant, plus reflective and creative studios with an editable canvas beside the chat.' },
      ],
    },
    {
      h2: 'Privacy and your work',
      qas: [
        { q: 'Who owns what I write?', a: 'You do; journals, stories, readings and generated images belong to you.' },
        { q: 'How is my account secured?', a: 'Secure httpOnly cookies, with content scoped per account.' },
      ],
    },
    {
      h2: 'Platforms and access',
      qas: [
        { q: 'Do I need to install anything?', a: 'No, it runs in the browser and is mobile-first.' },
        { q: 'Is there an iPhone or Android app?', a: 'Not a native one we can point to; add it to your home screen from the browser.' },
      ],
    },
    {
      h2: 'Studios',
      qas: [
        { q: 'Which studios are included in the price?', a: 'All nine, with no per-studio pricing — see <a href="/studios">/studios</a>.' },
        { q: 'Does the tarot studio use my real birth data?', a: 'Yes, if entered; the saved natal chart and archetype quiz feed every reading.' },
      ],
    },
  ];
  const allQas = sections.flatMap((s) => s.qas.map((qa) => ({ q: qa.q, a: qa.a.replace(/<[^>]+>/g, '') })));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      faqJsonLd(allQas),
      breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }]),
    ],
  };
  const bodyHtml = `
<p>BrightMind is a browser-based personal AI suite with nine studios for chat, journaling, story and memoir writing, document and image analysis, image generation, tarot and astrology, songwriting, ad copy, and music-video treatments. It is free for 3 days, then USD 10 per month for every studio, it runs in the browser on phone or desktop, and your work stays scoped to your account.</p>
${sections.map((s) => `
<h2>${esc(s.h2)}</h2>
${s.qas.map((qa) => `<h3>${esc(qa.q)}</h3><p>${qa.a}</p>`).join('\n')}
`).join('\n')}
`;
  return renderShell({
    path: '/faq', title, description, h1: 'BrightMind FAQ', bodyHtml, jsonLd,
    breadcrumbHtml: breadcrumb([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }]),
  });
}

// ───────────────────────────── /studios ─────────────────────────────

function renderStudiosIndex() {
  const title = 'BrightMind studios — nine AI tools in one account';
  const description = 'BrightMind is one subscription with nine studios inside it — chat, writing, analysis, image generation, tarot, songwriting, ads and music video — sharing one account memory.';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        itemListElement: STUDIOS.map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: s.name,
          url: `${BASE_URL}/studios/${s.slug}`,
        })),
      },
      breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Studios', path: '/studios' }]),
    ],
  };
  const bodyHtml = `
<p>BrightMind is one subscription with nine studios inside it. Each studio is a different working surface &mdash; a journal, a manuscript with character sheets, a tarot spread, a lyric canvas, an image generator &mdash; but they share your account memory, so context carries from one to the next. All nine are included in the USD 10 monthly price; none is sold separately.</p>
${STUDIOS.map((s) => `
<h3><a href="/studios/${s.slug}">${esc(s.name)}</a></h3>
<p>${esc(s.oneLiner)}</p>`).join('\n')}
`;
  return renderShell({
    path: '/studios', title, description, h1: 'Nine studios, one account.', bodyHtml, jsonLd,
    breadcrumbHtml: breadcrumb([{ name: 'Home', path: '/' }, { name: 'Studios', path: '/studios' }]),
  });
}

function renderStudioChild(slug) {
  const studio = STUDIOS.find((s) => s.slug === slug);
  if (!studio) return null;
  const title = `${studio.name} — inside BrightMind`;
  const description = studio.oneLiner;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Studios', path: '/studios' },
        { name: studio.name, path: `/studios/${slug}` },
      ]),
    ],
  };
  const bodyHtml = `
<p>${esc(studio.oneLiner)} ${esc(studio.body2)}</p>
<p>${esc(studio.name)} is included in the USD 10 monthly subscription after a free 3-day trial &mdash; no per-studio pricing or separate charge.</p>
<p><a href="/studios">&larr; Back to all studios</a></p>
`;
  return renderShell({
    path: `/studios/${slug}`, title, description, h1: studio.name, bodyHtml, jsonLd,
    breadcrumbHtml: breadcrumb([
      { name: 'Home', path: '/' },
      { name: 'Studios', path: '/studios' },
      { name: studio.name, path: `/studios/${slug}` },
    ]),
  });
}

// ───────────────────────────── /compare ─────────────────────────────

function renderCompare() {
  const title = 'BrightMind vs the other BrightMind apps — compared';
  const description = 'mymindsbrightai.com is a personal AI suite — not the BrightMind ADHD voice assistant, the BrightMind CBT wellbeing app, or the BrightMind AI education company. Here is how to tell them apart.';
  const faqs = [
    { q: 'Is this the same company as brightmind.club?', a: 'No.' },
    { q: 'Is this the same as brightmind.now?', a: 'No.' },
    { q: 'Is this the same as brightmind-ai.com?', a: 'No.' },
    { q: 'Which BrightMind is the ADHD voice assistant?', a: 'brightmind.club.' },
    { q: 'How much does this BrightMind cost?', a: 'Free for 3 days, then USD 10 a month for every studio.' },
    { q: 'Is there an iPhone or Android app?', a: 'It runs in the browser and is mobile-first; there is no verified app-store listing to point to.' },
    { q: 'Which one should I choose?', a: 'Pick by the job: this personal AI suite for creative and reflective work, brightmind.club for an ADHD voice assistant, brightmind.now for CBT practice, or brightmind-ai.com for education partnerships.' },
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      faqJsonLd(faqs),
      breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Compare', path: '/compare' }]),
    ],
  };
  const rows = [
    ['BrightMind', 'mymindsbrightai.com', 'Personal AI suite: nine studios', 'Browser, mobile-first', 'Free 3-day trial, then USD 10/month', 'One AI for creative and reflective work.'],
    ['BrightMind', 'brightmind.club', 'ADHD-focused AI voice assistant: voice calls, task lists, calendar and Todoist/TickTick integration', 'iPhone, Android', 'Free tier, then a paid Plus plan; check their site for current pricing', 'Something that rings you and walks you into a task.'],
    ['BrightMind', 'brightmind.now', 'CBT and wellbeing app: mood check-ins, CBT exercises (Emotion Journal, ABC Model, Perspective Shift), progress tracking', 'iPhone, Android, web sign-in', 'Free with essential tools, then BrightMind Pro', 'Structured CBT practice.'],
    ['BrightMind AI', 'brightmind-ai.com', 'Education company working with learners, teachers and institutions', 'Web', 'Not published', 'You are a school or education partner.'],
  ];
  const bodyHtml = `
<p>BrightMind at mymindsbrightai.com is a browser-based personal AI suite with nine studios &mdash; chat, journaling, story and memoir writing, document and image analysis, image generation, tarot and natal-chart astrology, songwriting, ad copy, and music-video treatments. It is free for 3 days, then USD 10 per month for every studio, and it is not affiliated with three other, separate products that also use the name BrightMind: brightmind.club (an ADHD voice assistant for iPhone and Android), brightmind.now (a CBT wellbeing app) and brightmind-ai.com (an education company).</p>

<table>
<thead><tr><th>Product</th><th>Domain</th><th>What it actually is</th><th>Platform</th><th>Price</th><th>Choose it if</th></tr></thead>
<tbody>
${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}
</tbody>
</table>

<h2>How to tell which BrightMind you are looking at</h2>
<ul>
  <li>Check the address bar &mdash; mymindsbrightai.com, brightmind.club, brightmind.now and brightmind-ai.com are four different domains.</li>
  <li>Check what the first screen asks for &mdash; a studio picker and chat canvas here, a voice-call setup on brightmind.club, a mood check-in on brightmind.now.</li>
  <li>Check for the name collision &mdash; if a search result or app-store listing does not match the domain you expected, it is one of the other three.</li>
</ul>

<h2>What mymindsbrightai.com is</h2>
<h3>Write</h3>
<p>Journal, story, memoir and poetry writing with continuity tools across sessions.</p>
<h3>Think</h3>
<p>General chat and Analyze Studio's conversation, image and document breakdowns.</p>
<h3>Make</h3>
<p>Imagine Studio's image generation, Ad Studio's campaign copy, and Music Video Studio's treatments.</p>
<h3>Reflect</h3>
<p>Tarot Studio's readings and natal chart, personally attuned to your saved chart and archetype quiz.</p>
<h3>What it is not</h3>
<p>Not an ADHD voice assistant, not a CBT exercise app, and not an education platform &mdash; those are the other three products above.</p>

<h2>If you were looking for one of the other three</h2>
<p>Looking for an AI that calls you and walks you into a task? That is <strong>brightmind.club</strong>.</p>
<p>Looking for structured CBT exercises and mood tracking? That is <strong>brightmind.now</strong>.</p>
<p>Looking for an education-sector partner? That is <strong>brightmind-ai.com</strong>.</p>

<h2>Frequently asked questions</h2>
${faqs.map((qa) => `<h3>${esc(qa.q)}</h3><p>${esc(qa.a)}</p>`).join('\n')}

<p style="font-size:12px; color:#777; margin-top:24px;">Prices and platforms above were read from each product's own public site on 1 November 2026; check their sites for current terms.</p>
`;
  return renderShell({
    path: '/compare', title, description,
    h1: 'BrightMind at mymindsbrightai.com — and the three other apps with the same name',
    bodyHtml, jsonLd,
    breadcrumbHtml: breadcrumb([{ name: 'Home', path: '/' }, { name: 'Compare', path: '/compare' }]),
  });
}

// ───────────────────────────── sitemap.xml ─────────────────────────────

function renderSitemap() {
  const urls = ROUTES.map((r) => `  <url>
    <loc>${BASE_URL}${r.path}</loc>
    <lastmod>${r.lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

// ───────────────────────────── dispatcher ─────────────────────────────

const STUDIO_SLUGS = new Set(STUDIOS.map((s) => s.slug));

/** Returns { html, contentType } for a marketing path, or null if not one of ours. */
function renderMarketingPath(pathname) {
  if (pathname === '/pricing') return { html: renderPricing(), contentType: 'text/html; charset=utf-8' };
  if (pathname === '/faq') return { html: renderFaq(), contentType: 'text/html; charset=utf-8' };
  if (pathname === '/studios') return { html: renderStudiosIndex(), contentType: 'text/html; charset=utf-8' };
  if (pathname === '/compare') return { html: renderCompare(), contentType: 'text/html; charset=utf-8' };
  if (pathname.startsWith('/studios/')) {
    const slug = pathname.slice('/studios/'.length).replace(/\/$/, '');
    if (STUDIO_SLUGS.has(slug)) {
      return { html: renderStudioChild(slug), contentType: 'text/html; charset=utf-8' };
    }
  }
  return null;
}

module.exports = {
  ROUTES,
  STUDIOS,
  renderMarketingPath,
  renderSitemap,
};
