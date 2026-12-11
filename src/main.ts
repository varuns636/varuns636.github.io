// Boot file: fonts, styles, smooth scroll, scroll animations and DOM behaviour.
// Later phases add the loader and the Three.js scene.
// Only the Latin subsets are loaded (Inter also gets latin-ext for the ₹ sign).
// Why: the full packages add Cyrillic, Greek and Vietnamese files we never use.
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-ext-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import './styles/index.css';

import { initLenis, lockScroll, scrollToTarget } from './scroll/lenis';
import { initTimelines } from './scroll/timeline';
import { initClock } from './ui/clock';
import { createLoader } from './ui/loader';
import { initCopyEmail } from './ui/copyEmail';
import { initNav } from './ui/nav';
import { initProjectGrid } from './ui/projects';
import { initOverlay } from './ui/overlay';
import { initDecrypt } from './ui/decrypt';
import { initCursor } from './ui/cursor';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.documentElement.classList.add('js');
const loader = createLoader();
initLenis(reducedMotion);
lockScroll(true); // no scrolling until the loader is gone
void document.fonts?.ready.then(() => loader.progress(0.35));
initClock();
initNav();
initCopyEmail();
initProjectGrid();
initDecrypt(reducedMotion);
initCursor(reducedMotion);
let gl: import('./three/index').GL | null = null;
initOverlay({
  onOpen: () => {
    lockScroll(true);
    gl?.setPaused(true); // the overlay covers the canvas: stop rendering
  },
  onClose: () => {
    lockScroll(false);
    gl?.setPaused(false);
  },
});
void initTimelines();

// The 3D scene is a separate file, downloaded while the loader is showing.
// Reduced-motion visitors keep the calm CSS versions (Phase 8 adds static renders).
async function bootGL() {
  const host = document.getElementById('gl');
  if (!host || reducedMotion) return;
  const { webglAvailable } = await import('./three/renderer');
  loader.progress(0.5);
  if (!webglAvailable()) return; // CSS fallbacks stay visible
  const { initGL } = await import('./three/index');
  loader.progress(0.8);
  gl = initGL(host);
  await gl.firstFrame;
  loader.progress(1);
}

void (async () => {
  try {
    await Promise.race([bootGL(), new Promise((r) => setTimeout(r, 3000))]);
  } catch (err) {
    console.warn('3D scene failed to start; showing the static page.', err);
  }
  const done = loader.finish();
  setTimeout(() => gl?.ignite(), 350);
  await done;
  lockScroll(false);
})();

document.querySelector('[data-top]')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  scrollToTarget(0, 2);
  document.getElementById('main')?.focus({ preventScroll: true });
});
