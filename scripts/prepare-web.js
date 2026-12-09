/* Statik web dosyalarını Capacitor için www/ klasörüne kopyalar */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'www');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const files = ['index.html', 'manifest.json', 'sw.js'];
const dirs = ['css', 'fonts', 'icons', 'js'];

files.forEach((f) => {
  const src = path.join(root, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(outDir, f));
});

dirs.forEach((d) => {
  const src = path.join(root, d);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(outDir, d), { recursive: true });
});

console.log('✔ Web varlıkları www/ dizinine hazırlandı.');
