import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Run the shipped offline application. Only the browser DOM boundary is replaced.
// Capture the initial page and controls by ID without an external DOM dependency.
export function openPage(search = '') {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const shell = html.split('<script>')[0];
  const data = html.match(/<script id="atlas-data"[^>]*>([\s\S]*?)<\/script>/)[1];
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const location = new URL('https://example.test/atlas/' + search);
  const nodes = new Map();
  const document = {
    getElementById(id) {
      if (!shell.includes('id="' + id + '"') && !nodes.get('app-root')?.innerHTML.includes('id="' + id + '"')) return null;
      if (!nodes.has(id)) {
        nodes.set(id, {
          innerHTML: '', textContent: id === 'atlas-data' ? data : '',
          classList: { toggle() {} },
          querySelectorAll: () => [],
          addEventListener(type, listener) { this['on' + type] = listener; },
        });
      }
      return nodes.get(id);
    },
  };
  const window = { location, history: { replaceState(_data, _title, url) { location.href = url; } } };
  runInNewContext(script, { URL, URLSearchParams, document, window }, { timeout: 2000 });
  return {
    get content() { return nodes.get('app-root').innerHTML; },
    get url() { return location.href; },
    element: document.getElementById,
  };
}
