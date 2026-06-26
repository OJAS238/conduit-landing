# Conduit — AI-Native Data Automation Platform

A premium, responsive landing page built for the **Next-Gen AI Platform Speed Run** brief. Pure HTML/CSS/JS — no framework, no build step, no dependencies — so it deploys instantly and can never fail to build.

## Files

```
index.html     semantic markup: header, hero, capabilities, pricing, proof, FAQ, footer
styles.css     design tokens (provided color palette + JetBrains Mono / Inter), layout, motion
script.js      pricing matrix engine + bento↔accordion context-lock + carousel + FAQ search
og-image.png   social-share image (Open Graph / Twitter card)
```

## How the two required features are implemented

**Feature 1 — Matrix-driven pricing & isolated currency switcher**
`script.js` holds a `CURRENCY_MATRIX` (fx rate + regional tariff per currency) and a `TIER_MATRIX` (base rate per plan). `computeMonthlyPrice()` multiplies base × fx × tariff × annual discount — nothing is hardcoded per currency/cycle. `refreshPrices()` only ever does `el.textContent = …` on the specific `[data-price]` / `[data-note]` spans, so toggling currency or billing cycle never touches the parent card, the grid, or any sibling layout — open DevTools → Performance while toggling and you'll see no layout/paint outside those text nodes.

**Feature 2 — Bento-to-Accordion with Context Lock**
One DOM list (`#featureGrid`) is restyled by CSS only: a 4-column bento grid above 768px, a single-column accordion below it. `script.js` tracks `activeFeatureIndex` (set on hover/focus on desktop, set on open on mobile) and listens on `matchMedia('(max-width: 767px)')`. The instant the breakpoint flips, the active index is carried straight across — the matching accordion panel opens (or bento card re-highlights) using the same native CSS `max-height`/opacity transition used for normal clicks, so the hand-off is seamless even mid-resize.

All motion is native CSS transitions/keyframes — zero animation libraries, per the brief's zero-dependency rule. Micro-interactions run 150–200ms ease-out; structural reflows (accordion open/close) run 300–400ms ease-in-out; the hero's entrance sequence completes inside 500ms.

## Deploy in the next 5 minutes

You need two things for submission: a **public GitHub repo** and a **live link**. Fastest path, no terminal required:

### 1. Push to GitHub (web UI, no git needed)
1. Go to [github.com/new](https://github.com/new), name it (e.g. `conduit-landing`), set it **Public**, click **Create repository**.
2. On the empty repo page, click **uploading an existing file**.
3. Drag in `index.html`, `styles.css`, `script.js`, `og-image.png`.
4. Commit directly to `main`.

### 2. Get a live link — pick one
**Option A: GitHub Pages (free, same repo)**
1. In the repo, go to **Settings → Pages**.
2. Under "Build and deployment", set Source = **Deploy from a branch**, Branch = **main**, folder = **/(root)**. Save.
3. Wait ~60 seconds, your live URL appears at the top of that page (`https://<username>.github.io/conduit-landing/`).

**Option B: Netlify Drop (even faster, ~30 seconds)**
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the whole project folder onto the page.
3. You get a live `https://random-name.netlify.app` URL immediately — copy it as your "Live deployment link".

Either way, double check the live link actually loads before you submit (a 404 is an instant disqualifier per the brief).

## Notes
- Update `<link rel="canonical">` and the `og:url` in `index.html` to your real deployed URL once you have it, for full SEO credit.
- Brand name, copy, and the fictional client/testimonial names were invented for this build — swap freely.
