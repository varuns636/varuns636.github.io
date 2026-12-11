// Boot loader: types the boot log (about 40ms per character) while a counter
// goes 000 to 100. The counter follows REAL readiness (fonts, 3D code, first
// frame), not a fake timer. Shown at least 1.2s and at most 3s.
// On repeat visits in the same tab session, the typing is skipped.
import { gsap } from 'gsap';
import { loaderLines } from '../content';

const MIN = 1200;
const MAX = 3000;

export interface Loader {
  /** Report real progress, 0..1. */
  progress(p: number): void;
  /** Wait for min time, then play the exit. Resolves when the page is revealed. */
  finish(): Promise<void>;
}

export function createLoader(): Loader {
  const el = document.querySelector<HTMLElement>('.loader');
  const log = document.querySelector<HTMLElement>('[data-loader-log]');
  const count = document.querySelector<HTMLElement>('[data-loader-count]');
  const root = document.documentElement;
  const repeat = root.classList.contains('booted');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();
  let real = 0;
  const shown = { v: 0 };

  if (!el) return { progress: () => {}, finish: async () => {} };
  // Stop the CSS failsafe: JavaScript is in control now.
  el.style.animation = 'none';

  // Typing.
  let typing: Promise<void> = Promise.resolve();
  if (log && !repeat && !reduced) {
    typing = (async () => {
      for (const line of loaderLines) {
        const row = document.createElement('div');
        row.className = 'is-current';
        log.append(row);
        for (let i = 1; i <= line.length; i++) {
          row.textContent = line.slice(0, i);
          // 12ms per character (not 40ms): the full log is ~130 characters,
          // and 40ms each would take 5s, longer than the 3s maximum.
          await wait(12);
        }
        row.className = '';
      }
    })();
  } else if (log) {
    log.textContent = loaderLines.join('\n');
  }

  // Counter eases toward the real progress.
  const tick = () => {
    shown.v += (real - shown.v) * 0.15;
    if (count) count.textContent = String(Math.round(shown.v * 100)).padStart(3, '0');
  };
  gsap.ticker.add(tick);

  return {
    progress(p) {
      real = Math.max(real, Math.min(1, p));
    },
    async finish() {
      const elapsed = performance.now() - start;
      const minWait = repeat || reduced ? 300 : MIN;
      await Promise.race([Promise.all([typing, wait(Math.max(0, minWait - elapsed))]), wait(MAX - elapsed)]);
      real = 1;
      await wait(180);
      gsap.ticker.remove(tick);
      if (count) count.textContent = '100';
      try {
        sessionStorage.setItem('lab-booted', '1');
      } catch {
        /* private mode */
      }
      el.classList.add('is-done');
      root.classList.add('gl-in');
      if (reduced) {
        el.remove();
        return;
      }
      // Text wipes up, then the black layer fades.
      await gsap
        .timeline()
        .to([log, count], { yPercent: -40, opacity: 0, duration: 0.5, ease: 'power3.in', stagger: 0.05 })
        .to(el, { opacity: 0, duration: 0.6, ease: 'power2.out' }, '-=0.1');
      el.remove();
    },
  };
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms)));
