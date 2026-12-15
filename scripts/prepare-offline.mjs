import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const output = resolve('offline');
const compiled = await readFile(join(output, 'index.html'), 'utf8');
const root = await readFile('index.html', 'utf8');
const script = compiled.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
const styles = [...compiled.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
const preloadPattern = /<!-- hero-image-preload -->[\s\S]*?<!-- \/hero-image-preload -->/;
const preload = compiled.match(preloadPattern);
if (!script || !styles.length || !preload) throw new Error('Entradas compiladas ausentes.');

const temporary = await mkdtemp(resolve('node_modules/.mpp-prerender-'));
try {
  await build({
    mode: 'offline',
    build: {
      ssr: 'src/app/prerender.tsx',
      outDir: temporary,
      rollupOptions: { output: { entryFileNames: 'render.mjs' } },
    },
  });
  const { renderHome } = await import(pathToFileURL(join(temporary, 'render.mjs')).href);
  const render = (html, prefix) => html.replace(
    /<!-- live-home -->[\s\S]*?<!-- \/live-home -->/,
    () => '<!-- live-home -->\n    <div id="root" data-prerendered>' + renderHome(prefix) + '</div>\n    <!-- /live-home -->',
  );
  const entry = [
    '<!-- live-server-entry -->',
    ...styles.map(([, path]) => `    <link rel="stylesheet" href="./offline/${path.replace(/^\.\//, '')}" />`),
    `    <script type="module" fetchpriority="low" src="./offline/${script[1].replace(/^\.\//, '')}"></script>`,
    '    <!-- /live-server-entry -->',
  ].join('\n');
  await writeFile('index.html', render(root, './offline').replace(
    /<!-- live-server-entry -->[\s\S]*?<!-- \/live-server-entry -->/,
    entry,
  ).replace(preloadPattern, preload[0].replaceAll('./assets/', './offline/assets/')));
  await writeFile(join(output, 'index.html'), render(compiled, '.'));
} finally {
  await rm(temporary, { recursive: true, force: true });
}
console.log('Prévia Live Server pronta com entradas versionadas e página inicial pré-renderizada.');
