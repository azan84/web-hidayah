// ═══════════════════════════════════════════════════════════════
//  BLOG POSTS INDEX
//  -----------------------------------------------------------------
//  To add a new blog post:
//    1. Create the full-article HTML file (copy an existing
//       blog-*.html file and edit the content inside <div class="blog-content">).
//    2. Add ONE new object to the top of the array below.
//       Newest posts go first: the first one is shown large.
//    3. Add its title to the <noscript> list in blog.html.
//
//  Fields:
//    file     – filename of the full-article HTML page
//    title    – post title (can include HTML entities)
//    tag      – category label shown as a pill badge
//    date     – display date, e.g. "April 2026"
//    readTime – e.g. "8 min read"
//    cover    – inline SVG line drawing, 480 x 240, in the style of the Classes
//               thumbnails. Colour strokes with var(--s1) teal, var(--s2) rust and
//               var(--sim-steel) grey so it works in light and dark. The same
//               drawing sits at the top of the article (<div class="blog-cover">).
//    excerpt  – first-paragraph teaser (HTML allowed)
// ═══════════════════════════════════════════════════════════════

const blogPosts = [
  {
    file: "blog-soft-sensors-microalgae.html",
    title: "Can We Trust a \u201CSmart\u201D Sensor in an Algae Tank? What Our New Review Found",
    tag: "New Paper",
    date: "December 2026",
    readTime: "9 min read",
    cover: '<svg viewBox="0 0 480 240" aria-hidden="true"><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M104 52V172a18 18 0 0 0 18 18H206a18 18 0 0 0 18-18V52"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M106 84q15-9 29 0t29 0t29 0t29 0"/><circle cx="130" cy="112" r="6" style="fill:var(--s1)"/><circle cx="152" cy="164" r="6" style="fill:var(--s1)"/><circle cx="176" cy="106" r="6" style="fill:var(--s1)"/><circle cx="200" cy="160" r="6" style="fill:var(--s1)"/><circle cx="128" cy="158" r="5" style="fill:var(--s1)"/><circle cx="190" cy="132" r="5" style="fill:var(--s1)"/><circle cx="158" cy="136" r="5" style="fill:var(--s1)"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s2)" d="M48 120H74M48 108v24"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s2)" d="M84 120h12M112 120h10M140 120h8M168 120h10M204 120h10M232 120h12"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M254 104h14v32h-14z"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M316 56V180H444"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M328 164C352 160 362 138 376 112S408 78 434 74"/><circle cx="338" cy="158" r="5" style="fill:var(--s2)"/><circle cx="362" cy="142" r="5" style="fill:var(--s2)"/><circle cx="380" cy="98" r="5" style="fill:var(--s2)"/><circle cx="410" cy="86" r="5" style="fill:var(--s2)"/></svg>',
    excerpt: "Our team has just published a review in <em>Algal Research</em> on <strong>soft sensors</strong>: physical sensors paired with smart models that watch microalgae grow in real time. Here is what we found, in plain language: why a high accuracy score can mislead, why sensor placement matters, and what it takes to make these sensors work on real algae farms&hellip;"
  },
  {
    file: "blog-microalgae-vs-astrophage.html",
    title: "Microalgae vs. Astrophage: How Science Fiction Reimagines Our Green Energy Future",
    tag: "Sci-Fi \u00d7 Science",
    date: "April 2026",
    readTime: "7 min read",
    cover: '<svg viewBox="0 0 480 240" aria-hidden="true"><circle cx="122" cy="128" r="56" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)"/><circle cx="106" cy="114" r="18" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)"/><circle cx="142" cy="146" r="7" style="fill:var(--s2)"/><circle cx="120" cy="158" r="5" style="fill:var(--s1)"/><circle cx="148" cy="112" r="5" style="fill:var(--s1)"/><circle cx="92" cy="146" r="4" style="fill:var(--s1)"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M158 84c10-14 4-24 16-34M174 104c14-6 16-18 30-20"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M216 128h42m-10-10 10 10-10 10"/><circle cx="366" cy="122" r="36" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s2)"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s2)" d="M366 66V48M366 196V178M422 122h18M292 122h18M406 82l12-12M314 174l12-12M406 162l12 12M314 70l12 12"/><circle cx="352" cy="114" r="5" style="fill:var(--s1)"/><circle cx="378" cy="108" r="5" style="fill:var(--s1)"/><circle cx="380" cy="136" r="5" style="fill:var(--s1)"/><circle cx="358" cy="138" r="5" style="fill:var(--s1)"/></svg>',
    excerpt: "If you\u2019ve watched the <em>Project Hail Mary</em> movie recently, you probably walked away with one question: \u201CCan a tiny, single-celled organism really save a planet?\u201D While Astrophage is purely science fiction, we have a real-world counterpart right here on Earth: <strong>Microalgae</strong>&hellip;"
  },
  {
    file: "blog-saf-microalgae.html",
    title: "The Green Skies Ahead: Sustainable Aviation Fuel (SAF) and Microalgae",
    tag: "Sustainability",
    date: "April 2026",
    readTime: "8 min read",
    cover: '<svg viewBox="0 0 480 240" aria-hidden="true"><circle cx="84" cy="132" r="42" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)"/><circle cx="72" cy="124" r="13" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)"/><circle cx="98" cy="146" r="7" style="fill:var(--s2)"/><circle cx="90" cy="110" r="5" style="fill:var(--s2)"/><circle cx="74" cy="152" r="4" style="fill:var(--s2)"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M142 132h26m-9-9 9 9-9 9"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s2)" d="M210 88c-16 24-26 38-26 54a26 26 0 0 0 52 0c0-16-10-30-26-54z"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s2)" d="M198 146a13 13 0 0 0 11 12"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M252 132h26m-9-9 9 9-9 9"/><g transform="rotate(-14 376 122)"><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M300 122c0-8 8-14 22-14H424c16 0 28 8 28 15s-12 13-28 13H322c-12 0-22-4-22-14z"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M306 110 292 82h16l20 26"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M392 136 352 178h-18l22-42"/><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--s1)" d="M388 108 366 84h-13l10 24"/></g><path fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--sim-steel)" d="M300 198h96M332 212h40"/></svg>',
    excerpt: "The aviation industry currently faces a massive challenge: how to decarbonize a sector that heavily relies on energy-dense, liquid fossil fuels. While electric batteries and hydrogen show promise for ground transport, they are currently too heavy or bulky for long-haul flights. Enter Sustainable Aviation Fuel (SAF) &mdash; and one of its most promising, futuristic feedstocks: microalgae&hellip;"
  }
  // ── Add new posts above this line ──
];
