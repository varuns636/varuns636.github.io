// "Decrypt" effect: when you hover or focus a nav link or button, its letters
// flicker through random characters and settle left to right on the real word.
// Only the visible text changes for ~0.45s; screen readers get a fixed
// aria-label with the real text, so nothing is announced twice.
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>_';
const DURATION = 450;

function textNodes(el: Element): Text[] {
  const out: Text[] = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim()) out.push(n as Text);
  return out;
}

export function initDecrypt(reducedMotion: boolean): void {
  if (reducedMotion) return;
  document.querySelectorAll<HTMLElement>('.nav-list a, .btn').forEach((el) => {
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent!.replace(/\s+/g, ' ').trim());
    const nodes = textNodes(el);
    const originals = nodes.map((n) => n.textContent!);
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION);
        nodes.forEach((node, i) => {
          const src = originals[i];
          const settled = Math.floor(t * src.length);
          let s = '';
          for (let k = 0; k < src.length; k++) {
            const ch = src[k];
            // Keep spaces, brackets and arrows; scramble letters not yet settled.
            s += k < settled || !/[A-Za-z0-9]/.test(ch) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          }
          node.textContent = s;
        });
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    el.addEventListener('pointerenter', run);
    el.addEventListener('focus', run);
  });
}
