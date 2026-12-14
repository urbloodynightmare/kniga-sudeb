import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'dist');
await mkdir(out, { recursive: true });
// Explicit asset list keeps repository files, tests and design boards out of APKs.
for (const name of ['app', 'data', 'favicon.svg']) {
  await cp(path.join(root, name), path.join(out, name), { recursive: true });
}
await cp(path.join(root, 'native/mobile.css'), path.join(out, 'app/mobile.css'));
await build({
  absWorkingDir: root, entryPoints: ['native/main.ts'],
  outfile: 'dist/app/native.js', bundle: true, format: 'esm',
  platform: 'browser', target: 'chrome109', minify: true, legalComments: 'linked',
  plugins: [{
    name: 'mobile-auth-redirect',
    setup(builder) {
      builder.onLoad({ filter: /[\\/]app[\\/]cloud\.js$/ }, async () => ({
        // Email confirmation and password recovery open the deployed website.
        // https://localhost inside an APK is not a reachable email redirect.
        contents: (await readFile(path.join(root, 'app/cloud-source.js'), 'utf8'))
          .replaceAll('location.origin+location.pathname', JSON.stringify('https://urbloodynightmare.github.io/kniga-sudeb/')),
        resolveDir: path.join(root, 'app'), loader: 'js',
      }));
    },
  }],
});
const source = await readFile(path.join(root, 'index.html'), 'utf8');
const html = source
  .replace('width=device-width, initial-scale=1', 'width=device-width, initial-scale=1, viewport-fit=cover')
  .replace('</head>', '  <link rel="stylesheet" href="./app/mobile.css">\n</head>')
  .replace(/src="\.\/app\/app\.js[^\"]*"/, 'src="./app/native.js"');
if (!html.includes('src="./app/native.js"')) throw new Error('Mobile entry point was not inserted');
await writeFile(path.join(out, 'index.html'), html);
console.log('Android web assets ready in dist/ (bundled UI, rules and spells).');
