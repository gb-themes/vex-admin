// gb-validate.js: client-side checks for any <form data-bs-validate novalidate>. A convenience only; the server must still validate.
// Bootstrap 6 shows a field's .invalid-feedback once the user has touched it (:user-invalid). This adds what CSS cannot:
// on submit, mark every invalid field and focus the first; data-gb-match="#otherId" requires equal values; aria-invalid for screen readers.
// <form data-gb-summary>: a failed submit also lists every problem at the top of the form, each linking to its field, and
// focuses that list (the GOV.UK pattern; best for longer forms). data-gb-check="name" runs window.gbChecks[name](value),
// an async check such as "is this username free?", showing a spinner in the field while it runs.
(() => {
  const fields = (form) => [...form.elements].filter((el) => el.willValidate);
  const check = (el) => {
    const other = el.dataset.gbMatch && document.querySelector(el.dataset.gbMatch);
    if (other) el.setCustomValidity(el.value && el.value !== other.value ? 'mismatch' : '');
    const bad = !el.checkValidity();
    el.setAttribute('aria-invalid', String(bad));
    // .is-invalid shows the message even on fields the user never touched; drop it as soon as the field is fixed
    if (!bad) el.classList.remove('is-invalid');
    return bad;
  };
  document.addEventListener('input', (e) => {
    const form = e.target.form;
    if (!form?.hasAttribute('data-bs-validate')) return;
    // Re-check the field and any field that must match it
    fields(form).filter((el) => el === e.target || el.dataset.gbMatch === `#${e.target.id}`).forEach(check);
  });
  // The message a field shows: its .invalid-feedback, else the browser's own
  const message = (el) => (el.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id))
    .find((m) => m?.classList.contains('invalid-feedback'))?.textContent ?? el.validationMessage;
  const label = (el) => (el.labels?.[0]?.textContent ?? el.name ?? '').replace(/\s*\*$/, '');
  const summarize = (form, bad) => {
    form.querySelector(':scope > .gb-error-summary')?.remove();
    if (!bad.length) return null;
    const box = document.createElement('div');
    box.className = 'gb-note gb-note-error gb-error-summary';
    box.tabIndex = -1;
    box.innerHTML = `<p class="fw-bold mb-2">There ${bad.length > 1 ? `are ${bad.length} problems` : 'is a problem'} to fix</p><ul class="mb-0"></ul>`;
    bad.forEach((el) => {
      const a = document.createElement('a');
      a.href = `#${el.id}`; a.textContent = `${label(el)}: ${message(el)}`;
      a.addEventListener('click', (ev) => { ev.preventDefault(); el.focus(); el.scrollIntoView({ block: 'center' }); });
      const li = document.createElement('li'); li.append(a); box.querySelector('ul').append(li);
    });
    form.prepend(box);
    return box;
  };
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form.hasAttribute('data-bs-validate')) return;
    const bad = fields(form).filter(check);
    const box = form.hasAttribute('data-gb-summary') ? summarize(form, bad) : null;
    if (!bad.length) return;
    e.preventDefault();
    bad.forEach((el) => el.classList.add('is-invalid'));
    (box ?? bad[0]).focus();
  });

  // Async field checks: spinner in the field while waiting, then the answer as the field's error or a "valid" message
  document.addEventListener('change', async (e) => {
    const el = e.target, name = el.dataset?.gbCheck, run = name && window.gbChecks?.[name];
    if (!run) return;
    el.setCustomValidity(''); el.classList.remove('is-valid');
    if (!el.value || !el.checkValidity()) return; // the field's own rules come first
    const wrap = el.closest('.form-floating') ?? el.parentElement, err = document.getElementById(`${el.id}Err`);
    err.dataset.gbText ??= err.textContent;
    wrap.classList.add('gb-checking'); el.setAttribute('aria-busy', 'true');
    const asked = el.value, problem = await run(asked);
    wrap.classList.remove('gb-checking'); el.removeAttribute('aria-busy');
    if (el.value !== asked) return; // typed on meanwhile: that value gets its own check
    el.setCustomValidity(problem); err.textContent = problem || err.dataset.gbText;
    el.classList.toggle('is-invalid', !!problem); el.classList.toggle('is-valid', !problem); el.setAttribute('aria-invalid', String(!!problem));
  });
  // Typing again clears an earlier check result until the next check
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset?.gbCheck) return;
    el.setCustomValidity(''); el.classList.remove('is-valid');
    if (el.checkValidity()) { el.classList.remove('is-invalid'); el.setAttribute('aria-invalid', 'false'); }
    const err = document.getElementById(`${el.id}Err`); if (err?.dataset.gbText) err.textContent = err.dataset.gbText;
  });
})();
