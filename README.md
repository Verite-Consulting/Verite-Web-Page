# Vérité website

Marketing website for **Vérité**, a dedicated AI consultancy for small and
mid-sized businesses. We identify practical AI use cases, build them with you,
and keep them running.

Live at [verite-consulting.com](https://verite-consulting.com), deployed by
GitHub Pages from `main` (`.github/workflows/static.yml`; custom domain via
`CNAME`).

## Structure

Plain static files: no build step, no framework, and every page renders fully
with JavaScript disabled. Folder-style clean URLs, one `index.html` per page.

| Path | Page |
| --- | --- |
| [`index.html`](./index.html) | Home: hero with the floating-nodes canvas, a condensed "What is Vérité?", the "How we work" stage rows, the "In their words" endorsements (the same quote boxes as Use Cases, a swipeable row on smaller screens; placeholders for now) and a closing CTA. |
| [`services/`](./services/index.html) | Services: why you need AI consulting, how we work (Discovery, Implementation, Maintenance) and an "In more detail" section on what each stage involves. No durations are shown for the stages; timings are agreed per engagement. |
| [`use-cases/`](./use-cases/index.html) | Use Cases: the track record, one full-width row per case, stacked (title and short description on the left, the key figure on the right). Copy an existing `<article class="case reveal">` for each new case. Below them, "In their words": endorsement quotes, one `<figure class="quote">` each (also placeholders for now). **The three current cards (Jane Plan, TLP, an anonymous e-commerce brand) are placeholders: replace every `[Placeholder: ...]` before this page goes live.** |
| [`about/`](./about/index.html) | Team (the nav says "Team"; the URL stays `/about/` so existing links keep working): the founders, the "worked at" logo strip and the closing statement. |
| [`newsletter/`](./newsletter/index.html) | Newsletter: a page intro and the list of issues, newest first (date on the left, title and summary on the right). **Placeholder page**: it carries `noindex` and is not in `sitemap.xml`; remove the robots line and add it to the sitemap once real issues are published. There is no sign-up form yet. |
| [`contact/`](./contact/index.html) | Contact: a native enquiry form (name, company, work email, company size, what AI could help with; optional AI stage and how you heard of us) that posts to Web3Forms (which emails enquiries@verite-consulting.com) and redirects to `contact/thanks/`; works without JavaScript. Email and LinkedIn below as the second option. |
| [`contact/thanks/`](./contact/thanks/index.html) | Thank-you page after a form submission (`noindex`, not in the sitemap). |
| [`privacy/`](./privacy/index.html) | Privacy policy (UK GDPR), linked from the footer and listed in `sitemap.xml`. Business address and ICO registration number are omitted until available. |

### Shared assets

| Path | What it is |
| --- | --- |
| [`assets/css/site.css`](./assets/css/site.css) | The one stylesheet every page links: the December 2026 redesign. Design tokens (off-white `#f8f8f6` ground ("Stone"), navy palette), light two-tone headings, mono section labels, 8px buttons, flat cards, numbered stage rows (homepage), the "How we work" flow diagram (Services), the navy CTA band, header, mobile menu, footer with the oversized wordmark, plus page-specific sections (Services panel and stacking cards, use-case cards, team, contact form, privacy policy). Motion is hover only. |
| [`assets/js/site.js`](./assets/js/site.js) | Shared scripts: footer year, and a reveal-on-scroll hook that the redesign leaves unstyled (motion is hover only). Progressive enhancement; pages work without it. |
| [`assets/js/hero-net.js`](./assets/js/hero-net.js) | Floating nodes joined by lines, in a band round the header text, drawn towards the cursor. Runs on the homepage hero and, in a quieter form (fewer, smaller, fainter nodes), on every subpage header: any `<canvas class="hero-net">` inside a `.hero` or `.page-hero`. Still frame under reduced motion; pauses off-screen. |
| [`assets/js/count-up.js`](./assets/js/count-up.js) | Use Cases only: figures marked `<span class="count" data-to="140">140</span>` count up from 0 once when their card scrolls into view. The HTML keeps the real figure, so nothing animates (and nothing is lost) with JavaScript off or under reduced motion. |
| [`assets/js/stack-cards.js`](./assets/js/stack-cards.js) | Services only: the stacking animation for the three "What happens at each stage" cards (each card pins below the header and the next slides over it). Switches itself off under reduced motion or when a card would not fit on screen, so phones and JavaScript-off get the plain stacked layout. |
| `assets/joe.jpg`, `assets/sam.jpg`, `assets/logos/` | Team photos and the greyed company logos. |
| `design/` | The original Claude Design source and design system this site implements. Reference only; do not edit. |

### Conventions

- The header and footer are duplicated in each HTML file (not injected by
  script). If you change them, change every page.
- Use root-relative paths (`/assets/...`, `/services/`) so nested pages resolve.
- Shared assets are linked with a `?v=` query. Bump it on every page when you change `site.css` or a script, so browsers fetch the new file instead of a cached one.
- The current page's nav link carries `aria-current="page"`.
- The mobile menu is a CSS-only `<details>` disclosure, so it works with
  JavaScript off.
- Copy is British English with no em dashes.
- `sitemap.xml` lists the five public pages plus the privacy policy; `robots.txt` points to it.

### Local preview

Serve the repo root (so root-relative paths resolve), for example:

```
python3 -m http.server 8000
```

then open `http://localhost:8000/`.
