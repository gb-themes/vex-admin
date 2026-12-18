// gb-inline.js: inline per-field editing. Each .gb-inline block shows a value with a pencil button; editing opens a
// small form (Save / Cancel, Esc cancels), saving shows a spinner, then "Saved" or an error with "Try again".
// Saving calls window.gbInlineSave(name, value) and expects a promise; replace it with your request (reject = error).
// The default only pretends: it waits, and fails once for a field marked data-gb-demo-fail, to show the error state.
(() => {
  const failedOnce = new Set();
  window.gbInlineSave ??= (name, value, block) => new Promise((ok, fail) => setTimeout(() => {
    if (block.hasAttribute('data-gb-demo-fail') && !failedOnce.has(name)) { failedOnce.add(name); fail(new Error('demo')); } else ok(value);
  }, 900));

  document.querySelectorAll('.gb-inline').forEach((block) => {
    const name = block.dataset.gbInline;
    const edit = block.querySelector('.gb-inline-edit'), shown = block.querySelector('.gb-inline-value');
    const status = block.querySelector('.gb-inline-status'), form = block.querySelector('.gb-inline-form');
    const field = form.querySelector('input, textarea, select'), save = form.querySelector('[type=submit]');
    const error = document.createElement('p');
    error.className = 'gb-inline-error'; error.setAttribute('role', 'alert'); error.hidden = true;
    form.querySelector('.gb-inline-actions').before(error);
    let saved = field.value, timer;

    const close = () => { form.hidden = true; edit.setAttribute('aria-expanded', 'false'); error.hidden = true; save.textContent = 'Save'; edit.focus(); };
    const cancel = () => { field.value = saved; field.classList.remove('is-invalid'); field.setAttribute('aria-invalid', 'false'); close(); };
    edit.setAttribute('aria-expanded', 'false');
    edit.addEventListener('click', () => {
      form.hidden = false; edit.setAttribute('aria-expanded', 'true'); status.textContent = '';
      field.focus(); field.select?.();
    });
    form.querySelector('[data-gb-inline-cancel]').addEventListener('click', cancel);
    form.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); cancel(); } });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) return; // gb-validate.js shows the field's own error
      error.hidden = true;
      const done = window.gbBusy(save, 'Saving…');
      try {
        await window.gbInlineSave(name, field.value, block);
        done();
        saved = field.value;
        shown.textContent = field.tagName === 'SELECT' ? field.selectedOptions[0].text : field.value;
        close();
        status.className = 'gb-inline-status gb-inline-saved'; status.textContent = '✓ Saved';
        clearTimeout(timer); timer = setTimeout(() => { status.textContent = ''; }, 4000);
      } catch {
        done();
        error.textContent = 'Could not save. Check your connection and try again.';
        error.hidden = false; save.textContent = 'Try again'; save.focus();
      }
    });
  });
})();
