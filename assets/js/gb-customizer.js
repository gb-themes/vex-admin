// gb-customizer: a theme customizer added with one line, after Bootstrap's JS:
//   <script src="assets/js/gb-customizer.js" defer></script>
// Adds a floating "Customize" button that opens a Bootstrap 6 drawer to change the colour (a preset, or a custom one),
// fonts, corners and light/dark mode (mode buttons run on gb-mode.js). Choices are saved in localStorage and export as custom.css.
(() => {
  // One saved state per page, so choices tried on one page never leak into another
  const KEY = `gb-customizer:${location.pathname}`;
  const root = document.documentElement;
  // Colour presets, if the theme lists them: <meta name="gb-presets" content="Name1|Name2|…"> (applied by gb-preset.js)
  const PRESETS = (document.querySelector('meta[name="gb-presets"]')?.content ?? '').split('|').filter(Boolean);
  const FONTS = {
    '': 'Theme default',
    '"Helvetica Neue", Helvetica, Arial, sans-serif': 'Helvetica / Arial',
    'system-ui, sans-serif': 'System font',
  };
  const RADII = {
    '': 'Theme default',
    square: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    soft: [2, 3, 4, 4, 5, 6, 8, 8, 10],
    round: [4, 6, 8, 10, 12, 14, 18, 20, 24],
  };

  // WCAG contrast, to step a custom colour until text on or in it is readable
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const mix = (hex, to, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t)
    .toString(16).padStart(2, '0')).join('');
  // Step the colour toward black (light mode) or white (dark mode) until text on bg reaches AA 4.5:1
  const readable = (hex, bg, to) => { for (let t = 0; t <= 1; t += 0.02) { const c = mix(hex, to, t); if (ratio(c, bg) >= 4.6) return c; } return to ? '#ffffff' : '#000000'; };

  // A custom colour becomes a full preset: every shade stepped until its text reaches AA on Ion's lightest and darkest
  // backgrounds (gb-preset.js applies them; the theme's preset CSS mixes the rest)
  const presetVars = (c) => {
    const solid = readable(c, '#ffffff', 0); // white text on it
    return {
      '--gb-link': readable(c, '#dcdfe0', 0), '--gb-link-dk': readable(c, '#363835', 255), '--gb-on-dark-link': readable(c, '#3a3c39', 255),
      '--gb-accent': solid, '--gb-acc-fg': '#fff', '--gb-pill': solid, '--gb-custom': c,
    };
  };

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
  let state = load();
  delete state.color; // older saves: the colour now lives in the site-wide preset

  // Turn the saved choices into CSS custom properties on <html>
  const vars = (s) => ({
    ...(s.body ? { '--bs-body-font-family': s.body } : {}),
    ...(s.heading ? { '--gb-heading-font': s.heading } : {}),
    ...(s.radius ? Object.fromEntries(RADII[s.radius].map((v, i) => [`--bs-radius-${i + 1}`, `${v}px`])) : {}),
  });

  let applied = [];
  const apply = () => {
    applied.forEach((p) => root.style.removeProperty(p));
    const v = vars(state);
    Object.entries(v).forEach(([p, val]) => root.style.setProperty(p, val));
    applied = Object.keys(v);
    localStorage.setItem(KEY, JSON.stringify(state));
  };
  if (Object.keys(state).length) apply();

  const opts = (o) => Object.entries(o).map(([v, t]) => `<option value='${v}'>${Array.isArray(t) ? v[0].toUpperCase() + v.slice(1) : t}</option>`).join('');

  const style = document.createElement('style');
  style.textContent = `@layer components {
    .gb-cz-toggle { position: fixed; inset: 50% auto auto 0; translate: 0 -50%; z-index: 1030; display: grid; place-items: center;
      inline-size: 2.75rem; block-size: 2.75rem; border: 0; border-radius: 0 var(--bs-radius-5) var(--bs-radius-5) 0;
      background: var(--bs-fg-body); color: var(--bs-bg-body); box-shadow: 0 6px 18px -6px rgb(0 0 0 / .4); }
    /* Phones: a round button in the bottom-left corner, so it never covers text mid-page */
    @media (max-width: 767.98px) { .gb-cz-toggle { inset: auto auto 1rem 1rem; translate: none; border-radius: 50%; } }
    .gb-cz-toggle:hover { background: var(--bs-primary-bg); color: var(--bs-primary-contrast); }
    .gb-cz-toggle:focus-visible { outline: 2px solid var(--bs-primary-focus-ring); outline-offset: 2px; }
    .gb-cz .form-field { margin-block-end: 1.25rem; }
    .gb-cz-swatches { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
    .gb-cz-swatches button { inline-size: 2rem; block-size: 2rem; padding: 0; border-radius: 50%; border: 2px solid var(--bs-bg-body);
      box-shadow: 0 0 0 1px var(--bs-border-color); overflow: hidden; }
    .gb-cz-swatches button span { display: block; block-size: 100%; background: linear-gradient(135deg, var(--gb-acc-bot) 50%, var(--gb-link) 50%); }
    .gb-cz-swatches button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--bs-fg-body); }
    .gb-cz-custom { display: inline-flex; align-items: center; gap: .5rem; font-size: .875rem; cursor: pointer; }
    /* Until a custom colour is chosen, the picker shows a colour wheel so it reads as "any colour" */
    .gb-cz-custom input { inline-size: 2rem; block-size: 2rem; padding: 0; border: 2px solid var(--bs-bg-body); border-radius: 50%;
      box-shadow: 0 0 0 1px var(--bs-border-color); cursor: pointer; background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red); }
    .gb-cz-custom input::-webkit-color-swatch-wrapper { padding: 0; } .gb-cz-custom input::-webkit-color-swatch { border: 0; border-radius: 50%; }
    .gb-cz-custom input::-moz-color-swatch { border: 0; border-radius: 50%; }
    :root:not([data-gb-preset="custom"]) .gb-cz-custom input::-webkit-color-swatch { opacity: 0; }
    :root:not([data-gb-preset="custom"]) .gb-cz-custom input::-moz-color-swatch { opacity: 0; }
    [data-gb-preset="custom"] .gb-cz-custom input { box-shadow: 0 0 0 2px var(--bs-fg-body); }
    .gb-cz-modes { display: flex; } .gb-cz-modes button { flex: 1; }
    .gb-cz-modes button[aria-pressed="true"] { background: var(--bs-fg-body); color: var(--bs-bg-body); border-color: var(--bs-fg-body); }
    /* Keep the page sharp and undimmed behind the panel: you need to see each change as you make it */
    .gb-cz::backdrop { background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none; }
    .gb-cz { box-shadow: 0 0 40px -10px rgb(0 0 0 / .35); max-inline-size: calc(100vw - 1.5rem); }
  }`;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'gb-cz-toggle';
  toggle.setAttribute('aria-label', 'Customize theme');
  toggle.title = 'Customize theme';
  toggle.dataset.bsToggle = 'drawer';
  toggle.dataset.bsTarget = '#gbCustomizer';
  toggle.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-.5a2 2 0 0 1 2-2h1.5a4.5 4.5 0 0 0 4.5-4.5C22 7 17.5 2 12 2Z"/></svg>';

  const panel = document.createElement('dialog');
  panel.className = 'drawer drawer-start gb-cz';
  panel.id = 'gbCustomizer';
  panel.setAttribute('aria-labelledby', 'gbCustomizerTitle');
  panel.innerHTML = `
    <div class="drawer-header"><h2 class="drawer-title h5" id="gbCustomizerTitle">Customize theme</h2>
      <button type="button" class="btn-close" data-bs-dismiss="drawer" aria-label="Close"></button></div>
    <div class="drawer-body">
      ${PRESETS.length && window.gbPreset ? `<fieldset class="form-field"><legend class="form-label">Colour</legend>
        <div class="gb-cz-swatches">${PRESETS.map((n, i) => `<button type="button" data-gb-preset-pick="${i + 1}" aria-label="${n}" title="${n}" aria-pressed="false"><span data-gb-preset="${i + 1}"></span></button>`).join('')}
          <label class="gb-cz-custom"><input type="color" id="gbCzColor" aria-describedby="gbCzContrast"> Custom</label></div>
        <p class="form-text mb-0" id="gbCzContrast" aria-live="polite"></p></fieldset>` : ''}
      <div class="form-field"><label class="form-label" for="gbCzHeading">Heading font</label><select class="form-control" id="gbCzHeading">${opts(FONTS)}</select></div>
      <div class="form-field"><label class="form-label" for="gbCzBody">Body font</label><select class="form-control" id="gbCzBody">${opts(FONTS)}</select></div>
      <div class="form-field"><label class="form-label" for="gbCzRadius">Corners</label><select class="form-control" id="gbCzRadius">${opts(RADII)}</select></div>
      <fieldset class="form-field"><legend class="form-label">Mode</legend>
        <div class="btn-group gb-cz-modes" role="group">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(([v, t]) => `<button type="button" class="btn-outline theme-secondary" data-gb-mode="${v}" aria-pressed="false">${t}</button>`).join('')}</div></fieldset>
      <div class="d-flex flex-wrap gap-3 mt-8">
        <button type="button" class="btn-solid theme-primary" id="gbCzSave">Download custom.css</button>
        <button type="button" class="btn-outline theme-primary" id="gbCzCopy">Copy CSS</button>
        <button type="button" class="btn-outline theme-secondary" id="gbCzReset">Reset</button>
      </div>
    </div>`;

  document.head.append(style);
  document.body.append(toggle, panel);
  const $ = (s) => panel.querySelector(s);

  // Show the page's current state (another control, like the demo's switcher, may have changed it)
  const sync = () => {
    $('#gbCzHeading').value = state.heading ?? '';
    $('#gbCzBody').value = state.body ?? '';
    $('#gbCzRadius').value = state.radius ?? '';
    window.dispatchEvent(new Event('gb-mode:show')); // gb-mode.js marks the current mode
    if (!$('#gbCzColor')) return;
    const p = root.dataset.gbPreset ?? '1';
    panel.querySelectorAll('[data-gb-preset-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.gbPresetPick === p)));
    const custom = getComputedStyle(root).getPropertyValue('--gb-custom').trim();
    if (custom) $('#gbCzColor').value = custom;
    $('#gbCzContrast').textContent = p === 'custom'
      ? 'Custom colour, adjusted where needed so text on it passes AA in light and dark mode.'
      : `${PRESETS[p - 1] ?? PRESETS[0]} preset. Pick another, or a custom colour.`;
  };
  const set = (patch) => { state = { ...state, ...patch }; apply(); sync(); };

  toggle.addEventListener('click', sync);
  window.addEventListener('gb-preset:change', sync);
  $('#gbCzHeading').addEventListener('change', (e) => set({ heading: e.target.value }));
  $('#gbCzBody').addEventListener('change', (e) => set({ body: e.target.value }));
  $('#gbCzRadius').addEventListener('change', (e) => set({ radius: e.target.value }));
  $('#gbCzColor')?.addEventListener('input', (e) => window.gbPreset('custom', presetVars(e.target.value)));

  $('#gbCzReset').addEventListener('click', () => {
    state = {};
    apply();
    localStorage.removeItem(KEY);
    window.gbPreset?.('1');
    sync();
  });

  // The same CSS for copy and download: drop it into the theme's custom.css, which loads last
  const cssText = () => {
    const preset = root.dataset.gbPreset;
    const colour = preset === 'custom' ? presetVars(getComputedStyle(root).getPropertyValue('--gb-custom').trim()) : {};
    const lines = Object.entries({ ...colour, ...vars(state) }).map(([p, val]) => `  ${p}: ${val};`);
    return `/* custom.css, made with the gb theme customizer.${preset ? `\n   Colour preset ${preset}: set <html data-gb-preset="${preset}">.` : ''} */\n:root {\n${lines.join('\n')}\n}\n`;
  };
  const flash = (btn, text) => { const old = btn.textContent; btn.textContent = text; setTimeout(() => { btn.textContent = old; }, 1500); };

  $('#gbCzCopy').addEventListener('click', async (e) => {
    await navigator.clipboard.writeText(cssText());
    flash(e.target, 'Copied');
  });
  $('#gbCzSave').addEventListener('click', (e) => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([cssText()], { type: 'text/css' })), download: 'custom.css' });
    a.click();
    URL.revokeObjectURL(a.href);
    flash(e.target, 'Downloaded');
  });
})();
