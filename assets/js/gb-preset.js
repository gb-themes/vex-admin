// gb-preset: colour presets for themes that define them (<html data-gb-preset="n">, n from 1).
// Any [data-gb-preset-pick="n"] button switches the whole site to preset n and remembers it ("gb-preset" in
// localStorage; apply it in <head> before paint, as for gb-mode). Pickers get aria-pressed. window.gbPreset(n) does the same.
// window.gbPreset('custom', vars) makes a preset from CSS variables (set inline on <html>, saved as "gb-preset-vars").
(() => {
  const root = document.documentElement;
  const mark = () => document.querySelectorAll('[data-gb-preset-pick]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.gbPresetPick === (root.dataset.gbPreset ?? '1'))));
  const custom = () => { try { return JSON.parse(localStorage.getItem('gb-preset-vars')) ?? {}; } catch { return {}; } };
  window.gbPreset = (n, vars) => {
    Object.keys(custom()).forEach((p) => root.style.removeProperty(p));
    if (!n || n === '1') { delete root.dataset.gbPreset; } else { root.dataset.gbPreset = n; }
    if (n === 'custom') Object.entries(vars).forEach(([p, v]) => root.style.setProperty(p, v));
    try {
      if (root.dataset.gbPreset) { localStorage.setItem('gb-preset', n); } else { localStorage.removeItem('gb-preset'); }
      if (n === 'custom') { localStorage.setItem('gb-preset-vars', JSON.stringify(vars)); } else { localStorage.removeItem('gb-preset-vars'); }
    } catch { /* storage blocked (private mode): the colour still applies to this page */ }
    mark();
    window.dispatchEvent(new Event('gb-preset:change'));
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-gb-preset-pick]'); if (b) window.gbPreset(b.dataset.gbPresetPick); });
  mark();
})();
