# Varun S — Portfolio v2

Live: https://varuns636.github.io/

A scroll-driven portfolio. As you scroll, a procedural 3D scene plays forward
(and rewinds when you scroll back up): a sunset coastal highway turns to night,
the camera flies into one lit window of a tower, finds a coder at his desk, and
finally dives into his laptop screen, where the contact card opens.

## Stack and why

- **Vite + TypeScript** — fast dev server, small static build, type safety.
- **Three.js** — the 3D scene. Everything is built in code (no 3D model files),
  so it loads fast. It is lazy-loaded after the page has painted.
- **GSAP + ScrollTrigger** — ties every animation to scroll position, so the
  page plays, rewinds and pauses with the scrollbar.
- **Lenis** — smooth scrolling that stays in sync with GSAP.
- **Plain CSS** with design tokens — no framework needed for one page.

All text lives in `src/content.ts` and is rendered into real HTML at build time,
so search engines and screen readers get the full content even without JavaScript.

## Project layout

```
src/
  content.ts        all text and links (single source of truth)
  render.ts         builds the HTML from content.ts at build time
  main.ts           boot: loader, scroll, UI, then loads the 3D scene
  scroll/           Lenis + all scroll timelines
  ui/               nav, clock, cursor, decrypt text, dialog, etc.
  three/            renderer, camera path, scene
    world/          sky, ocean, city, palms, road, room (coder + laptop)
  styles/           CSS split per section
```

## Accessibility and performance

- Respects "reduced motion": no 3D or scroll animation, content shown plainly.
- Works without WebGL (plain dark background, same content).
- Keyboard friendly: skip link, visible focus, dialog traps and returns focus.
- Quality tiers (high / medium / low) plus an FPS watchdog that lowers quality
  if a device struggles.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + build to dist/
npm run preview  # serve the build
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site
and publishes `dist/` to GitHub Pages.

The previous Next.js version of this site is kept on the `old-site` branch.
