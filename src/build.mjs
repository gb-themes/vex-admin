// Builds the Vex Admin pages: layout.html + partials/*.html + pages/*.html -> ../<page>.html (plain HTML, no runtime).
// Run: node vex-admin/src/build.mjs   (Node 18+, no dependencies)
// Tokens: {{title}} {{description}} {{robots}} {{main}} {{site}} {{include:name}} {{include:name id=x}}. A partial missing
// from partials/ comes from ../../shared/partials/ in the multi-theme source (a release ships them all in partials/). A page starts with
// <!-- title: Page title -->, then <!-- description: One or two sentences for search results -->, then optionally
// <!-- robots: noindex --> for pages search engines should skip (accounts, search results, errors).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(src, p), 'utf8');
const include = (html, depth = 0) => {
  if (depth > 5) throw new Error('include nesting too deep');
  // {{include:name}} or {{include:name id=x}}: the id fills {{id}} in the partial, so repeated forms keep unique ids
  return html.replace(/\{\{include:([\w-]+)(?: id=(\w+))?\}\}/g, (_, name, id) =>
    include(read(existsSync(join(src, `partials/${name}.html`)) ? `partials/${name}.html` : `../../shared/partials/${name}.html`)
      .trimEnd().replaceAll('{{id}}', id ?? name), depth + 1));
};

const layout = read('layout.html');
const site = layout.match(/og:site_name" content="([^"]+)"/)[1];
for (const file of readdirSync(join(src, 'pages')).filter((f) => f.endsWith('.html'))) {
  const page = read(`pages/${file}`);
  const head = page.match(/^<!-- title: (.+?) -->\n<!-- description: (.+?) -->\n(?:<!-- robots: (noindex) -->\n)?/);
  if (!head) throw new Error(`${file}: must start with <!-- title: ... --> and <!-- description: ... --> lines`);
  const [, title, description, noindex] = head;
  // Attribute-safe, since both land in content="..."
  const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  let html = include(layout.replace('{{main}}', page.slice(head[0].length).trimEnd()))
    .replace(/\n[ \t]*\{\{robots\}\}/, noindex ? '\n  <meta name="robots" content="noindex">' : '')
    .replaceAll('{{title}}', title).replaceAll('{{description}}', esc(description)).replaceAll('{{site}}', site);
  // Mark the current page in every menu
  html = html.replace(new RegExp(`(<a class="nav-link" href="${file}")`, 'g'), '$1 aria-current="page"');
  if (/\{\{/.test(html)) throw new Error(`${file}: unresolved token`);
  writeFileSync(join(src, '..', file), html);
  console.log('built', file);
}
