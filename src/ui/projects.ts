// "View all files / View less" toggle for the project grid.
// The height animates with GSAP from 0 to the measured content height.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToTarget } from '../scroll/lenis';

export function initProjectGrid(): void {
  const btn = document.querySelector<HTMLButtonElement>('[data-grid-toggle]');
  const wrap = document.getElementById('files-grid');
  if (!btn || !wrap) return;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'View less ↑' : 'View all files ↓';
    gsap.killTweensOf(wrap);
    if (open) {
      wrap.hidden = false;
      if (reduced()) return ScrollTrigger.refresh();
      gsap.fromTo(wrap, { height: 0 }, { height: 'auto', duration: 0.7, ease: 'power3.inOut', onComplete: () => ScrollTrigger.refresh() });
      gsap.fromTo(wrap.querySelectorAll('.grid-card'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, delay: 0.15, ease: 'power2.out' });
    } else {
      const done = () => {
        wrap.hidden = true;
        gsap.set(wrap, { clearProps: 'height' });
        ScrollTrigger.refresh();
        scrollToTarget(btn, 0.8);
      };
      if (reduced()) return done();
      gsap.to(wrap, { height: 0, duration: 0.5, ease: 'power3.inOut', onComplete: done });
    }
  });
}
