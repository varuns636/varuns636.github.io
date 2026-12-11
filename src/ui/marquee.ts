// Scroll-driven skill ribbons.
// Position = (scroll progress x distance) + a short-lived boost from scroll speed.
// The boost always decays back to zero, so the resting position depends only on
// scroll progress: scrolling back up rewinds the ribbons exactly.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollVelocity } from '../scroll/lenis';

export function initMarquee(): () => void {
  const ribbons = Array.from(document.querySelectorAll<HTMLElement>('.ribbon'));
  if (!ribbons.length) return () => {};
  const state = ribbons.map((el, i) => ({
    el,
    tracks: Array.from(el.querySelectorAll<HTMLElement>('.ribbon__track')),
    dir: i === 0 ? -1 : 1,
    width: 0,
    boost: 0,
    skew: 0,
  }));
  const measure = () => state.forEach((s) => (s.width = s.tracks[0]?.offsetWidth ?? 0));
  measure();

  let progress = 0;
  const st = ScrollTrigger.create({
    trigger: '.about',
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => (progress = self.progress),
    onRefresh: (self) => {
      measure();
      progress = self.progress;
    },
  });

  const tick = () => {
    const v = gsap.utils.clamp(-60, 60, scrollVelocity());
    for (const s of state) {
      if (!s.width) continue;
      // Boost and skew ease toward the current speed, then back to zero.
      s.boost += (v * 4 * s.dir - s.boost) * 0.08;
      s.skew += (gsap.utils.clamp(-4, 4, v * 0.12) - s.skew) * 0.1;
      const base = progress * s.width * 0.9 * s.dir;
      const x = gsap.utils.wrap(-s.width, 0, base + s.boost - (s.dir > 0 ? s.width : 0));
      for (const t of s.tracks) t.style.transform = `translate3d(${x}px,0,0) skewX(${-s.skew}deg)`;
    }
  };
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    st.kill();
    state.forEach((s) => s.tracks.forEach((t) => (t.style.transform = '')));
  };
}
