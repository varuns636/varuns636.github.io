// Splits a text element into visual lines, each wrapped in a mask:
// <span class="line"><span class="line__in">...</span></span>
// The outer span hides overflow, so the inner one can slide in from below.
// Text stays real DOM text, so screen readers and copy-paste still work.
export function splitLines(el: HTMLElement): HTMLElement[] {
  const text = (el.textContent ?? '').trim();
  const words = text.split(/\s+/);
  el.replaceChildren(
    ...words.flatMap((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      s.style.display = 'inline-block';
      return i ? [document.createTextNode(' '), s] : [s];
    }),
  );
  const spans = Array.from(el.querySelectorAll<HTMLSpanElement>('span'));
  const lines: string[][] = [];
  let lastTop = Number.NaN;
  for (const s of spans) {
    if (s.offsetTop !== lastTop) {
      lines.push([]);
      lastTop = s.offsetTop;
    }
    lines[lines.length - 1].push(s.textContent ?? '');
  }
  const inners: HTMLElement[] = [];
  el.replaceChildren(
    ...lines.map((ws) => {
      const outer = document.createElement('span');
      outer.className = 'line';
      const inner = document.createElement('span');
      inner.className = 'line__in';
      inner.textContent = ws.join(' ');
      outer.append(inner);
      inners.push(inner);
      return outer;
    }),
  );
  return inners;
}
