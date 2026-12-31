// Build : copie public/ vers dist/, génère les icônes PNG depuis icon.svg, copie les polices, minifie.
import { cpSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { buildSync } from 'esbuild';

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
mkdirSync('dist/icons', { recursive: true });
mkdirSync('dist/fonts', { recursive: true });

const svg = readFileSync('public/icon.svg');
const icon = (size, pad, file) => {
  const inner = Math.round(size * (1 - 2 * pad));
  return sharp(svg).resize(inner, inner).png().toBuffer().then(buf =>
    sharp({ create: { width: size, height: size, channels: 4, background: '#EDEBFB' } })
      .composite([{ input: buf, gravity: 'center' }]).png().toFile('dist/icons/' + file));
};
await Promise.all([
  icon(192, 0, 'icon-192.png'), icon(512, 0, 'icon-512.png'), icon(512, 0.12, 'maskable-512.png'),
  icon(180, 0, 'apple-touch-icon.png'), icon(48, 0, 'favicon.png')
]);

cpSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2', 'dist/fonts/archivo.woff2');

for (const f of ['app.js', 'mouv.js', 'papier.js', 'mouv.css', 'papier.css', 'icons.js', 'motion.js', 'fx-kit.js', 'guide.js', 'i18n.js', 'catalog.js', 'card.js', 'sw.js', 'styles.css', 'paquets.css'])
  buildSync({ entryPoints: ['public/' + f], outfile: 'dist/' + f, minify: true, target: f.endsWith('.css') ? undefined : 'es2020', allowOverwrite: true, logLevel: 'error' });
console.log('Lutin build OK');
