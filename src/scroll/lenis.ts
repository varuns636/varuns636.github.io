// Smooth scrolling with Lenis, driven by GSAP's ticker.
// Why one ticker: Lenis, ScrollTrigger and (later) the 3D render all update
// in the same animation frame, so nothing lags one frame behind the scroll.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

export function initLenis(reducedMotion: boolean): Lenis | null {
  if (reducedMotion) return null; // native scrolling for reduced motion
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export const getLenis = () => lenis;

/** Scroll speed, roughly in pixels per frame. Positive = scrolling down. */
export function scrollVelocity(): number {
  if (lenis) return lenis.velocity;
  return 0;
}

export function scrollToTarget(target: string | number | HTMLElement, duration = 1.4): void {
  if (lenis) {
    lenis.scrollTo(target, { duration });
    return;
  }
  if (typeof target === 'number') window.scrollTo({ top: target });
  else (typeof target === 'string' ? document.querySelector(target) : target)?.scrollIntoView();
}

export function lockScroll(locked: boolean): void {
  if (!lenis) return;
  if (locked) lenis.stop();
  else lenis.start();
}
