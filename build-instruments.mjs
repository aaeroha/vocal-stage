import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';

const root = path.dirname(fileURLToPath(import.meta.url));
const requireLocal = createRequire(import.meta.url);
let dependencies = requireLocal;
try {
  requireLocal.resolve('@tailwindcss/node');
} catch {
  dependencies = createRequire(path.join(root, '../webp-vocal/package.json'));
}

const { build } = dependencies('esbuild');
const { compile, optimize } = dependencies('@tailwindcss/node');
const { Scanner } = dependencies('@tailwindcss/oxide');
const source = path.join(root, 'instruments');
const modules = path.dirname(path.dirname(dependencies.resolve('tailwindcss/package.json')));

const theme = await readFile(path.join(source, 'theme.css'), 'utf8');
const compiler = await compile(theme, { base: modules, onDependency() {} });
const scanner = new Scanner({ sources: [{ base: source, pattern: '**/*.{tsx,ts}', negated: false }] });
const styles = optimize(compiler.build(scanner.scan()), { minify: true }).code;

await Promise.all(['piano', 'test', 'anatomy'].map(instrument => build({
  absWorkingDir: root,
  entryPoints: ['instruments/main.tsx'],
  outfile: `instruments/runtime/${instrument}.js`,
  nodePaths: [modules],
  bundle: true,
  minify: true,
  format: 'iife',
  // Three's fallback decoder URLs are evaluated before setDecoderPath().
  // The same bundle also runs from an inline frame, whose baseURI is the host page.
  define: { 'import.meta.url': 'document.baseURI', INSTRUMENT: JSON.stringify(instrument) },
  jsx: 'automatic',
  target: ['es2022'],
  legalComments: 'inline',
})));
await writeFile(path.join(root, 'instrument.css'), styles + '\n');
