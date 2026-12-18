// gb-mode.js: Light / Dark / Auto for every [data-gb-mode="light|dark|auto"] button on the page (header switch, customizer).
// One choice saved for all pages in localStorage "gb-mode"; Auto removes data-bs-theme so the page follows the device.
// Pair it with the one-line <head> script that applies the saved mode before first paint.
(() => {
  const root = document.documentElement;
  const show = () => document.querySelectorAll('[data-gb-mode]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.gbMode === (root.dataset.bsTheme ?? 'auto'))));
  // Delegated, so buttons added later (the customizer panel) work too
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gb-mode]');
    if (!b) return;
    const m = b.dataset.gbMode;
    if (m === 'auto') { delete root.dataset.bsTheme; localStorage.removeItem('gb-mode'); } else { root.dataset.bsTheme = m; localStorage.setItem('gb-mode', m); }
  });
  // Any change of mode, from any script, refreshes every switch's pressed state
  new MutationObserver(show).observe(root, { attributes: true, attributeFilter: ['data-bs-theme'] });
  window.addEventListener('gb-mode:show', show);
  show();
})();
