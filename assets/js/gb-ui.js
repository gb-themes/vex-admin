// gb-ui.js: small shared behaviours for every theme's pages

// Busy button: gbBusy(button, 'Saving…') shows a spinner and the text, blocks double clicks and tells screen readers;
// it returns a function that puts the button back.
window.gbBusy = (btn, text) => {
  const html = btn.innerHTML;
  btn.disabled = true; btn.setAttribute('aria-busy', 'true');
  btn.innerHTML = `<span class="spinner-border spinner-sm" aria-hidden="true"></span> ${text}`;
  return () => { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = html; };
};

// Toasts: gbToast('Saved.') or gbToast('Could not save.', { type: 'error', action: { label: 'Try again', run: fn } }).
// Success toasts close themselves after 5 s; errors stay until closed or acted on, so nobody misses them.
const toastBox = () => document.querySelector('.gb-toasts')
  ?? document.body.appendChild(Object.assign(document.createElement('div'), { className: 'gb-toasts' }));
window.gbToast = (message, { type = 'success', action } = {}) => {
  const box = toastBox();
  const t = document.createElement('div');
  t.className = `toast show gb-toast gb-toast-${type}`;
  t.setAttribute('role', type === 'error' ? 'alert' : 'status');
  t.innerHTML = `<div class="toast-body"></div><div class="gb-toast-actions"></div>`;
  t.querySelector('.toast-body').textContent = message;
  const actions = t.querySelector('.gb-toast-actions');
  const close = () => t.remove();
  if (action) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn gb-btn-light'; b.textContent = action.label;
    b.addEventListener('click', () => { close(); action.run(); }); actions.append(b);
  }
  const x = document.createElement('button'); x.type = 'button'; x.className = 'btn-close'; x.setAttribute('aria-label', 'Close');
  x.addEventListener('click', close); actions.append(x);
  box.append(t);
  if (type !== 'error') setTimeout(close, 5000);
  return t;
};

// Demo notice: <html data-gb-demo> shows a small note in the corner (below any toasts) that the content is sample data.
// Remove the attribute on a real site. Closing it hides it for the rest of the visit
if (document.documentElement.hasAttribute('data-gb-demo') && !sessionStorage.getItem('gb-demo-closed')) {
  const note = document.createElement('aside');
  note.className = 'toast show gb-toast gb-demo';
  note.setAttribute('aria-label', 'Demo notice');
  note.innerHTML = '<p class="toast-body mb-0"><b>Demo template.</b> Names, people, events and prices here are examples, not real data.</p>'
    + '<div class="gb-toast-actions"><button type="button" class="btn-close" aria-label="Close demo notice"></button></div>';
  note.querySelector('button').addEventListener('click', () => { sessionStorage.setItem('gb-demo-closed', '1'); note.remove(); });
  toastBox().append(note);
}
// Arrival: whatever is on screen when the page opens rises in, in reading order (max 12 steps); the rest reveals on scroll.
// Only blocks with no block of the same kind around them are counted, so nested panels don't double up
// A colour preset picked from the list replays all of it, with the load spinner, so the page looks freshly loaded in its
// new colours without a real reload (scroll position and anything typed stay). Not for the custom colour, which changes as it is dragged
const restart = (a) => { a.cancel(); a.play(); };
const arrive = () => {
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const kinds = 'main h1, main .gb-panel, main figure, main .gb-searchbar, main .breadcrumb, .gb-feed > li, .gb-tiles > li, .gb-postlist > li, .gb-people > li, .gb-events > li, .gb-product-grid > *, .gb-ion-posts > li, .gb-stationery > *';
  let i = 0;
  document.querySelectorAll(kinds).forEach((el) => {
    const { top, bottom } = el.getBoundingClientRect();
    if (el.closest('dialog, .gb-ion-hero') || el.parentElement.closest('.gb-in') || top > innerHeight || bottom < 0) return;
    el.classList.add('gb-in');
    el.style.setProperty('--gb-i', Math.min(i++, 12));
    el.getAnimations().forEach(restart);
  });
};
arrive();
window.addEventListener('gb-preset:change', () => {
  const root = document.documentElement;
  if (root.dataset.gbPreset === 'custom' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  root.style.setProperty('--gb-enter', '.45s');
  root.getAnimations({ subtree: true }).filter((a) => a.effect?.target === root && a.effect.pseudoElement).forEach(restart);
  document.querySelectorAll('.gb-ion-hero').forEach((h) => h.getAnimations({ subtree: true }).forEach(restart));
  arrive();
  setTimeout(() => root.style.setProperty('--gb-enter', '0s'), 1000);
});
// Code samples: each <pre class="gb-code"> gets a Copy button (only where the clipboard is available)
if (navigator.clipboard) document.querySelectorAll('pre.gb-code').forEach((pre) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'gb-code-copy', textContent: 'Copy' });
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(pre.querySelector('code').textContent); window.gbToast('Code copied.'); }
    catch { window.gbToast('Could not copy. Select the code and copy it by hand.', { type: 'error' }); }
  });
  pre.append(b);
});
// Counters: <dd data-gb-count="1284">1,284</dd> counts up from 0 the first time it scrolls into view. The real number is in
// the page already, so readers without JavaScript or who prefer less motion just see it
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const fmt = new Intl.NumberFormat(document.documentElement.lang || undefined);
  const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    seen.unobserve(target);
    const end = Number(target.dataset.gbCount), start = performance.now(), ms = 1200;
    const step = (now) => {
      const t = Math.min((now - start) / ms, 1);
      target.textContent = fmt.format(Math.round(end * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-gb-count]').forEach((el) => seen.observe(el));
}
// Contents menus (.gb-toc): the link to the section being read gets aria-current="location", and a long menu scrolls
// itself to keep that link in view. "Being read" = the last heading above the upper third of the screen
document.querySelectorAll('.gb-toc').forEach((toc) => {
  const links = [...toc.querySelectorAll('a[href^="#"]')].map((a) => [document.getElementById(decodeURIComponent(a.hash.slice(1))), a]).filter(([t]) => t)
    .sort(([x], [y]) => (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  if (!links.length) return;
  let queued = false;
  const update = () => {
    queued = false;
    let current = links[0][1];
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    for (const [t, a] of links) { if (atEnd || t.getBoundingClientRect().top <= innerHeight / 3) current = a; else break; }
    if (current.hasAttribute('aria-current')) return;
    links.forEach(([, a]) => a.removeAttribute('aria-current'));
    current.setAttribute('aria-current', 'location');
    const r = current.getBoundingClientRect(), b = toc.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) toc.scrollTop += r.top - b.top - b.height / 3;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
});
// Drawer menus: close after following a link inside them
document.querySelectorAll('[data-gb-close]').forEach((el) => el.addEventListener('click', (e) => {
  if (e.target.closest('a')) el.closest('dialog')?.close();
}));
// Page-load spinner (gb-base.css): entrance animations wait for it on the first load only, never on later slide changes
setTimeout(() => document.documentElement.style.setProperty('--gb-enter', '0s'), 1000);
// Hero loops: <video data-gb-loop> play while on screen. They start paused for readers who prefer less motion, and the
// hero's [data-gb-loops] button pauses or plays them all (WCAG 2.2.2); paused, each shows its poster frame
const loops = [...document.querySelectorAll('video[data-gb-loop]')];
if (loops.length) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('[data-gb-loops]');
  const onScreen = new Map();
  let paused = still.matches;
  const sync = () => {
    toggle?.setAttribute('aria-pressed', String(paused));
    // play() rejects when a pause interrupts it before it starts; that is the outcome we asked for, so nothing to report
    loops.forEach((v) => (paused || !onScreen.get(v) ? v.pause() : v.play().catch(() => {})));
  };
  const seen = new IntersectionObserver((entries) => { entries.forEach((e) => onScreen.set(e.target, e.isIntersecting)); sync(); }, { threshold: 0.25 });
  loops.forEach((v) => seen.observe(v));
  still.addEventListener('change', () => { paused = still.matches; sync(); });
  toggle?.addEventListener('click', () => { paused = !paused; sync(); });
}
// Fixed prefix inside a field: <input value="+49 " data-gb-prefix="+49 ">. The prefix stays typed in and cannot be
// deleted or typed before; the cursor always lands after it, and only digits and spaces follow (a pasted "+49 …" or
// "0049 …" loses its own copy of the code)
document.querySelectorAll('input[data-gb-prefix]').forEach((f) => {
  const pre = f.dataset.gbPrefix, code = pre.replace(/\D/g, '');
  let last = pre;
  const tidy = () => {
    // A damaged prefix (an edit that reached into it) brings back the last good value; an emptied field keeps the prefix
    if (!f.value.startsWith(pre)) { f.value = f.value ? last : pre; f.setSelectionRange(f.value.length, f.value.length); return; }
    const rest = f.value.slice(pre.length).replace(new RegExp(`^\\s*(\\+|00)${code}\\s*`), '').replace(/[^\d ]/g, '');
    const v = pre + rest.slice(0, Math.max(0, (f.maxLength > 0 ? f.maxLength : 99) - pre.length));
    if (f.value !== v) { const end = Math.max(pre.length, v.length - (f.value.length - f.selectionEnd)); f.value = v; f.setSelectionRange(end, end); }
    last = v;
  };
  const keepOut = () => { if (document.activeElement === f && f.selectionStart < pre.length) f.setSelectionRange(pre.length, Math.max(pre.length, f.selectionEnd)); };
  f.addEventListener('keydown', (e) => {
    const home = ['Home', 'ArrowUp', 'PageUp'].includes(e.key) || (e.key === 'ArrowLeft' && (e.metaKey || f.selectionStart <= pre.length));
    if (home) { e.preventDefault(); f.setSelectionRange(pre.length, e.shiftKey ? f.selectionEnd : pre.length); }
  });
  f.addEventListener('beforeinput', (e) => {
    const s = f.selectionStart, end = f.selectionEnd;
    if (e.inputType.startsWith('delete')) {
      if (end <= pre.length || (s === end && s <= pre.length && e.inputType.includes('Backward'))) e.preventDefault();
      else if (s < pre.length) { e.preventDefault(); f.setRangeText('', pre.length, end, 'end'); tidy(); } // a selection across the prefix deletes only the number part
      return;
    }
    // Typing or pasting with the cursor in the prefix goes in just after it instead
    if (s < pre.length) { e.preventDefault(); f.setRangeText(e.data ?? e.dataTransfer?.getData('text') ?? '', pre.length, Math.max(pre.length, end), 'end'); tidy(); }
  });
  f.addEventListener('input', tidy);
  ['focus', 'click', 'keyup', 'select'].forEach((t) => f.addEventListener(t, () => setTimeout(keepOut)));
  if (f.value.startsWith(pre)) last = f.value; else tidy();
});
// Tooltips: an icon-only button or link shows its accessible name on hover and keyboard focus (Bootstrap starts the
// tooltip on first use). Opt out with data-gb-no-tip. The tooltip repeats the label, so the duplicate description it
// would add for screen readers is dropped (only automatic tooltips: they repeat the name)
document.querySelectorAll('a, button').forEach((el) => {
  if (el.closest('[data-gb-no-tip]') || el.hasAttribute('data-bs-toggle')) return;
  const hidden = [...el.querySelectorAll('.visually-hidden')].map((h) => h.textContent).join(' ').trim();
  const shown = el.textContent.replace(hidden, '').trim();
  const name = el.getAttribute('aria-label') || hidden;
  if (shown || !name) return;
  el.dataset.bsToggle = 'tooltip';
  el.dataset.bsTitle = name;
  el.dataset.gbTip = '';
  if (el.closest('.gb-modes')) el.dataset.bsPlacement = 'left'; // the mode strip sits on the right edge: point into the page
});
document.addEventListener('inserted.bs.tooltip', (e) => {
  const el = e.target;
  if (el.hasAttribute('data-gb-tip')) requestAnimationFrame(() => el.removeAttribute('aria-describedby'));
});
// Dismissible blocks: a close button hides its block
document.querySelectorAll('[data-gb-dismiss]').forEach((b) => b.addEventListener('click', () => { b.parentElement.hidden = true; }));
// Resend buttons (e.g. a text-message code): data-gb-resend="<seconds>" waits that long before the first resend,
// shows "Sending…" while sending, then counts down again. Messages go to the element named by aria-describedby.
document.querySelectorAll('[data-gb-resend]').forEach((btn) => {
  const label = btn.textContent, wait = Number(btn.dataset.gbResend) || 30;
  const status = document.getElementById(btn.getAttribute('aria-describedby'));
  const countdown = () => {
    let left = wait;
    btn.disabled = true;
    const tick = () => {
      if (left <= 0) { btn.disabled = false; btn.textContent = label; return; }
      btn.textContent = `${label} in ${left--} s`;
      setTimeout(tick, 1000);
    };
    tick();
  };
  btn.addEventListener('click', () => {
    const done = window.gbBusy(btn, 'Sending…');
    // Demo delay: a real site sends the request here and runs the code below when it answers
    setTimeout(() => {
      done();
      if (status) status.textContent = 'A new code is on its way. It can take a minute to arrive.';
      countdown();
    }, 800);
  });
  countdown();
});

// Money fields: <input data-gb-money> in a .gb-affix field (or an .input-group) whose .gb-affix-text (.input-group-text) shows the currency symbol.
// The currency is the field's data-gb-money="USD", else the site default <html data-gb-currency="EUR">; numbers are
// grouped for the field's or <html>'s data-gb-locale="de-DE" (else the page language) when the field is left.
document.querySelectorAll('input[data-gb-money]').forEach((el) => {
  const root = document.documentElement;
  const currency = el.dataset.gbMoney || root.dataset.gbCurrency || 'EUR';
  const locale = el.dataset.gbLocale || root.dataset.gbLocale || root.lang || undefined;
  const fmt = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' });
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: fmt.resolvedOptions().minimumFractionDigits, maximumFractionDigits: fmt.resolvedOptions().maximumFractionDigits });
  const symbol = el.closest('.gb-affix, .input-group')?.querySelector('.gb-affix-text, .input-group-text');
  if (symbol) {
    const parts = fmt.formatToParts(1);
    symbol.textContent = parts.find((p) => p.type === 'currency').value;
    symbol.title = currency;
    // Where the locale writes the symbol after the amount (12,50 €), show it after the field too
    if (parts.findIndex((p) => p.type === 'currency') > parts.findIndex((p) => p.type === 'integer')) {
      if (symbol.parentElement.classList.contains('gb-affix')) symbol.parentElement.classList.add('gb-affix-end'); else symbol.parentElement.append(symbol);
    }
  }
  const decimal = number.formatToParts(1.1).find((p) => p.type === 'decimal').value;
  // Either way of typing works: a last "." or "," with 1–2 digits after it is the decimal point, the rest is grouping
  const parse = (v) => {
    const d = v.replace(/[^0-9.,-]/g, '');
    const [, whole = d, frac = ''] = d.match(/^(.*?)[.,]([0-9]{1,2})$/) ?? [];
    return /^-?([0-9]{1,3}([.,][0-9]{2,3})*|[0-9]*)$/.test(whole) && /[0-9]/.test(d) ? Number(`${whole.replace(/[.,]/g, '')}.${frac || 0}`) : NaN;
  };
  el.inputMode = 'decimal';
  el.addEventListener('focus', () => { if (el.value) el.value = el.value.replace(new RegExp(`[^0-9${decimal}-]`, 'g'), ''); });
  el.addEventListener('blur', () => {
    const n = parse(el.value);
    el.setCustomValidity(el.value && !Number.isFinite(n) ? 'not a number' : '');
    if (el.value && Number.isFinite(n)) el.value = number.format(n);
  });
});
// Prefix or suffix inside a field (.gb-affix, gb-base.css): the typed text keeps clear of the fixed part, whatever its
// width. Runs last, after the money fields have set their symbols
document.querySelectorAll('.gb-affix > :is(.gb-affix-text, .gb-affix-icon)').forEach((a) => a.parentElement.style.setProperty('--gb-affix-w', `${a.offsetWidth}px`));
