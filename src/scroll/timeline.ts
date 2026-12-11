// All scroll choreography for the DOM. Every tween is "scrubbed": it is tied to
// scroll position, not to time. Scroll down plays it, scroll up rewinds it.
// gsap.matchMedia() builds these only when motion is allowed, and undoes them
// automatically when the media query stops matching (e.g. the window shrinks).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { splitLines } from '../ui/splitLines';
import { initMarquee } from '../ui/marquee';

gsap.registerPlugin(ScrollTrigger);

const MOTION = '(prefers-reduced-motion: no-preference)';
const DESKTOP = '(min-width: 901px)';

function progressBar() {
  const bar = document.querySelector<HTMLElement>('.progress');
  if (!bar) return;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => bar.style.setProperty('--progress', self.progress.toFixed(4)),
  });
}

function hero() {
  const headline = document.querySelector<HTMLElement>('.hero__headline');
  const lines = headline ? splitLines(headline) : [];
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=150%', pin: true, scrub: 1 },
  });
  // Giant name rises and fills in.
  tl.fromTo('.hero__giant', { yPercent: 32 }, { yPercent: -22, duration: 1 }, 0)
    .fromTo('.giant--fill', { '--fill': 0 }, { '--fill': 1, duration: 0.9 }, 0.1)
    // Copy exits upward, line by line.
    .to('.hero__copy > .label', { yPercent: -120, opacity: 0, duration: 0.25 }, 0)
    .to(lines, { yPercent: -110, duration: 0.3, stagger: 0.08 }, 0.02)
    .to('.hero__actions', { y: -30, opacity: 0, duration: 0.25 }, 0.1)
    .to('.hero__status', { opacity: 0, duration: 0.2 }, 0)
    // CSS orb stand-in: lifts toward the camera, grows, then dissolves.
    .to('.hero__orb', { y: '-30vh', scale: 1.4, duration: 0.8 }, 0)
    .to('.hero__orb', { opacity: 0, duration: 0.3 }, 0.6);
}

function ribbonsSection(isDesktop: boolean) {
  const kill = initMarquee();
  gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.ribbons',
        start: isDesktop ? 'top top' : 'top bottom',
        end: isDesktop ? '+=120%' : 'bottom top',
        pin: isDesktop,
        scrub: 1,
      },
    })
    .fromTo('.phone-fallback', { rotateY: -30, rotate: -12, scale: 0.8 }, { rotateY: 200, rotate: 8, scale: 1.1 });
  return kill;
}

function about() {
  const text = document.querySelector<HTMLElement>('.about__text');
  if (text) {
    const lines = splitLines(text);
    gsap.fromTo(lines, { yPercent: 105 }, {
      yPercent: 0,
      ease: 'none',
      stagger: 0.08,
      scrollTrigger: { trigger: text, start: 'top 88%', end: 'top 45%', scrub: 1 },
    });
  }
  gsap.fromTo('.about__head > *', { y: 40, opacity: 0 }, {
    y: 0, opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.about__head', start: 'top 90%', end: 'top 60%', scrub: 1 },
  });
  gsap.fromTo('.facts li', { y: 16, opacity: 0 }, {
    y: 0, opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.facts', start: 'top 92%', end: 'top 70%', scrub: 1 },
  });

  // Count-ups, scrubbed by scroll (scroll back up and they count down).
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target,
      ease: 'none',
      onUpdate: () => (el.textContent = String(Math.round(obj.v)).padStart(2, '0')),
      scrollTrigger: { trigger: '.stats', start: 'top 90%', end: 'top 50%', scrub: 1 },
    });
  });
}

function record() {
  // The 1px line draws down as you scroll through the list...
  gsap.fromTo('.timeline__line', { '--draw': 0 }, {
    '--draw': 1,
    ease: 'none',
    scrollTrigger: { trigger: '.timeline', start: 'top 60%', end: 'bottom 60%', scrub: true },
  });
  // ...and each entry lights up when the line's tip reaches it (same 60% mark).
  document.querySelectorAll<HTMLElement>('.entry').forEach((entry) => {
    ScrollTrigger.create({ trigger: entry, start: 'top 60%', toggleClass: 'is-on' });
  });
  gsap.fromTo('.record__head > *', { y: 40, opacity: 0 }, {
    y: 0, opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.record', start: 'top 85%', end: 'top 45%', scrub: 1 },
  });
}

// Pin length per case file, in viewport heights.
const PER_FILE = 0.8;

function caseFiles(isDesktop: boolean) {
  const files = gsap.utils.toArray<HTMLElement>('.file');
  if (!isDesktop) {
    // Mobile: plain stacked cards, each sliding up as it arrives.
    files.forEach((file) => {
      gsap.fromTo(file.querySelector('.file__card'), { y: 60, opacity: 0 }, {
        y: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: file, start: 'top 92%', end: 'top 55%', scrub: 1 },
      });
    });
    return;
  }
  // Desktop: the stage is pinned; one card at a time slides in from the right.
  const n = files.length;
  const jumps = gsap.utils.toArray<HTMLElement>('.files__jump');
  let active = -1;
  const setActive = (i: number) => {
    if (i === active) return;
    active = i;
    files.forEach((f, k) => f.classList.toggle('is-active', k === i));
    jumps.forEach((j, k) => j.classList.toggle('is-active', k === i));
    // Tell the 3D scene, so the laptop's editor tab shows this project.
    dispatchEvent(new CustomEvent('casefile', { detail: { index: i, id: files[i]?.dataset.file } }));
  };
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.files__stage',
      start: 'top top',
      end: () => `+=${innerHeight * PER_FILE * n}`,
      pin: true,
      scrub: 1,
      onUpdate: (self) => setActive(Math.min(n - 1, Math.floor(self.progress * n))),
    },
  });
  tl.fromTo('.files__side', { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 }, 0);
  files.forEach((file, i) => {
    const card = file.querySelector('.file__card');
    // In: from the right. Out: up and away (except the last card, which stays).
    tl.fromTo(card, { x: 120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 }, i === 0 ? 0.05 : i);
    if (i < n - 1) tl.to(card, { y: -50, opacity: 0, duration: 0.25 }, i + 0.75);
  });
  tl.to({}, { duration: 0.2 }); // hold the last card a moment
  setActive(0);

  // Index buttons and keyboard focus both scroll to the right file.
  const st = tl.scrollTrigger!;
  const goTo = (i: number, instant = false) => {
    const y = st.start + ((i + 0.45) / n) * (st.end - st.start);
    const lenis = (window as unknown as { __lenis?: { scrollTo(y: number, o?: object): void } }).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: instant ? 0 : 1.2, immediate: instant });
    else window.scrollTo({ top: y });
  };
  jumps.forEach((j, i) => j.addEventListener('click', () => goTo(i)));
  files.forEach((f, i) =>
    f.addEventListener('focusin', () => {
      if (active !== i) goTo(i, true);
    }),
  );
}

function stack(isDesktop: boolean) {
  const drawers = gsap.utils.toArray<HTMLElement>('.drawer');
  if (isDesktop) {
    // Pin the panel; each category's chips arrive one after another.
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.stack', start: 'top top', end: '+=200%', pin: true, scrub: 1 },
    });
    tl.fromTo('.stack__panel', { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4 }, 0);
    drawers.forEach((d, i) => {
      const at = 0.3 + i * 0.8;
      tl.fromTo(d.querySelector('.drawer__label'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 }, at)
        .fromTo(d.querySelectorAll('.chip'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.25, stagger: 0.03 }, at + 0.15);
    });
    tl.fromTo('.stack__total', { opacity: 0 }, { opacity: 1, duration: 0.3 });
  } else {
    drawers.forEach((d) => {
      gsap.fromTo(d.querySelectorAll('.drawer__label, .chip'), { opacity: 0, y: 12 }, {
        opacity: 1, y: 0, stagger: 0.03, ease: 'none',
        scrollTrigger: { trigger: d, start: 'top 90%', end: 'top 60%', scrub: 1 },
      });
    });
  }
}

function contact() {
  // Pinned: the first half is the camera's dive into the laptop screen (nothing
  // covers it); then the contact card fades in, as if it opened on that screen.
  gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: '.contact', start: 'top top', end: '+=150%', pin: true, scrub: 1 },
    })
    .to({}, { duration: 0.55 })
    .fromTo('.contact__card', { y: 60, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.35 })
    .to({}, { duration: 0.1 });
}

// Scrim strength per section: light over the hero and contact scenes,
// darker where there is a lot of text to read.
function scrim() {
  const el = document.querySelector<HTMLElement>('.scrim');
  if (!el) return;
  const set = (v: number) => gsap.to(el, { '--scrim': v, duration: 0.6, ease: 'power2.out', overwrite: true });
  const zones: [string, number][] = [
    ['#about', 0.75],
    ['#service-record', 0.85],
    ['#case-files', 0.2],
    ['#stack', 0.2],
    ['#contact', 0.2],
  ];
  gsap.set(el, { '--scrim': 0 });
  ScrollTrigger.create({ trigger: '#index', start: 'top top', end: 'bottom center', onEnterBack: () => set(0) });
  zones.forEach(([id, v]) =>
    ScrollTrigger.create({ trigger: id, start: 'top center', end: 'bottom center', onEnter: () => set(v), onEnterBack: () => set(v) }),
  );
}

function build() {
  const mm = gsap.matchMedia();
  mm.add({ motion: MOTION, desktop: DESKTOP }, (ctx) => {
    const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
    if (!motion) return; // reduced motion: everything stays static and visible
    document.documentElement.classList.add('has-motion');
    hero();
    const killMarquee = ribbonsSection(desktop);
    about();
    record();
    caseFiles(desktop);
    stack(desktop);
    contact();
    return () => {
      killMarquee();
      document.documentElement.classList.remove('has-motion');
    };
  });
  return mm;
}

export async function initTimelines(): Promise<void> {
  progressBar();
  scrim();
  // Wait for the web fonts: line splitting measures real text widths,
  // and the fallback font has different widths.
  await document.fonts?.ready;
  let mm = build();
  // When the width changes, lines wrap differently: rebuild everything.
  let lastW = innerWidth;
  let timer = 0;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return; // ignore mobile address-bar height changes
    lastW = innerWidth;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      mm.revert();
      mm = build();
      ScrollTrigger.refresh();
    }, 250);
  });
}
