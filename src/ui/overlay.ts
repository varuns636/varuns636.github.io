// Full-screen case-file overlay. Uses the native <dialog> element:
// showModal() makes the rest of the page inert (focus stays inside)
// and the Esc key closes it for free.
import { caseFiles } from '../content';

const pad = (n: number) => String(n).padStart(2, '0');

export function initOverlay(hooks: { onOpen?: () => void; onClose?: () => void } = {}): (id: string) => void {
  const dialog = document.getElementById('file-dialog') as HTMLDialogElement | null;
  if (!dialog) return () => {};
  const slot = (name: string) => dialog.querySelector<HTMLElement>(`[data-d="${name}"]`)!;
  let opener: HTMLElement | null = null;

  const open = (id: string) => {
    const i = caseFiles.findIndex((f) => f.id === id);
    const f = caseFiles[i];
    if (!f) return;
    opener = document.activeElement as HTMLElement | null;
    slot('meta').textContent = `File ${pad(i + 1)} / ${pad(caseFiles.length)}`;
    slot('title').textContent = f.title;
    slot('badge').textContent = f.badge ?? '';
    slot('badge').hidden = !f.badge;
    slot('summary').textContent = f.summary;
    slot('detail').textContent = f.detail;
    slot('detail').hidden = !f.detail;
    slot('stack').replaceChildren(
      ...f.stack.map((s) => Object.assign(document.createElement('li'), { className: 'chip', textContent: s })),
    );
    const links = slot('links');
    links.replaceChildren(
      ...f.links.map((l) =>
        Object.assign(document.createElement('a'), {
          className: 'btn btn--line',
          href: l.href,
          target: '_blank',
          rel: 'noopener noreferrer',
          textContent: `${l.label} ↗`,
        }),
      ),
    );
    if (f.linksNote) links.append(Object.assign(document.createElement('p'), { className: 'classified', textContent: f.linksNote }));
    dialog.showModal();
    document.documentElement.classList.add('is-locked');
    hooks.onOpen?.();
  };

  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('is-locked');
    hooks.onClose?.();
    opener?.focus();
  });
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close());
  // Click on the dark backdrop (outside the panel) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-open-file]');
    if (btn) open(btn.dataset.openFile!);
  });
  return open;
}
