// Navigation: mobile menu toggle, active link highlight, section counter.
// In-page links use Lenis for a smooth glide (plain jump if reduced motion).
import { scrollToTarget } from '../scroll/lenis';

export function initNav(): void {
  const btn = document.querySelector<HTMLButtonElement>('.menu-btn');
  const list = document.getElementById('nav-list');
  const close = () => {
    btn?.setAttribute('aria-expanded', 'false');
    list?.classList.remove('is-open');
  };
  btn?.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    list?.classList.toggle('is-open', open);
  });
  list?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) close();
  });
  // Every in-page link (#id), anywhere on the page.
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.classList.contains('skip-link')) return;
    const id = a.getAttribute('href')!;
    const el = id === '#' ? null : document.querySelector<HTMLElement>(id);
    if (!el) return;
    e.preventDefault();
    scrollToTarget(id === '#index' ? 0 : el, id === '#index' ? 2 : 1.4);
    history.replaceState(null, '', id);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  // Active link + [0X/06] counter. Service record belongs to "About" in the nav.
  const links = document.querySelectorAll<HTMLAnchorElement>('[data-nav]');
  const counter = document.querySelector<HTMLElement>('[data-counter]');
  const navFor: Record<string, string> = { 'service-record': 'about' };
  const sections = document.querySelectorAll<HTMLElement>('main section[data-section]');
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        const id = navFor[el.id] ?? el.id;
        links.forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === id));
        if (counter) counter.textContent = el.dataset.section ?? '01';
      }
    },
    { rootMargin: '-45% 0px -45% 0px' },
  );
  sections.forEach((s) => io.observe(s));
}
