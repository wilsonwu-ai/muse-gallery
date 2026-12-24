import { build } from 'esbuild';
import { existsSync, writeFileSync, readFileSync } from 'node:fs';
import prompts from '../src/prompts.json' with { type: 'json' };
import media from '../src/media.json' with { type: 'json' };
for (const p of prompts.prompts) {
  const info = media[p.slug];
  if (!info || !existsSync(info.file) || !existsSync(info.poster) || !p.promptEn || !p.promptZh)
    throw Error('Incomplete library entry ' + p.slug);
}
const generated = existsSync('gym/new-take.mp4');
await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  format: 'iife',
  minify: true,
  legalComments: 'eof',
  loader: { '.txt': 'text' },
  charset: 'utf8',
  target: 'es2020',
  jsx: 'automatic',
  outfile: 'build/gallery.js',
  define: { 'process.env.NODE_ENV': '"production"', __HAS_TAKE__: JSON.stringify(generated) },
});
writeFileSync(
  'build/licenses.txt',
  ['react', 'react-dom', 'lucide-react', 'scheduler']
    .map((lib) => lib + '\n' + readFileSync('node_modules/' + lib + '/LICENSE', 'utf8'))
    .join('\n\n'),
);
console.log('Built the offline gallery. Open index.html to browse.');
