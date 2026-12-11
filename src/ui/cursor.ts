// A ring that trails the mouse, on devices with a real mouse only.
// The normal cursor stays visible (better for accessibility); the ring grows
// over links and buttons, and shows a short label like "TALK" over 3D objects.
import { gsap } from 'gsap';

export function initCursor(reducedMotion: boolean): void {
  if (reducedMotion || !matchMedia('(pointer: fine)').matches) return;
  const ring = document.createElement('div');
  ring.className = 'cursor';
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = '<span class="cursor__label"></span>';
  document.body.append(ring);
  const label = ring.firstElementChild as HTMLElement;

  // quickTo = one reusable tween per axis; smooth and cheap.
  const x = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3.out' });
  const y = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3.out' });
  addEventListener('pointermove', (e) => {
    ring.classList.add('is-on');
    x(e.clientX);
    y(e.clientY);
    const t = e.target as Element | null;
    ring.classList.toggle('is-link', Boolean(t?.closest('a, button, [role="button"]')));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => ring.classList.remove('is-on'));

  // The 3D hover code writes the label to <html data-cursor="...">.
  new MutationObserver(() => {
    const text = document.documentElement.dataset.cursor ?? '';
    label.textContent = text;
    ring.classList.toggle('has-label', text !== '');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-cursor'] });
}
