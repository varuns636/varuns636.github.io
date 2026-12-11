// Copy-email button: copies the address, shows COPIED for 1.5s and
// announces the result to screen readers through an aria-live region.
export function initCopyEmail(): void {
  const status = document.querySelector<HTMLElement>('[data-copy-status]');
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const label = btn.querySelector<HTMLElement>('[data-copy-label]');
    let timer = 0;
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy ?? '';
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch {
        ok = false;
      }
      if (label) label.textContent = ok ? 'Copied' : 'Press ⌘C';
      if (status) status.textContent = ok ? 'Email address copied to clipboard.' : 'Copy failed. Select the email address to copy it.';
      btn.classList.toggle('is-done', ok);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (label) label.textContent = 'Copy';
        btn.classList.remove('is-done');
      }, 1500);
    });
  });
}
