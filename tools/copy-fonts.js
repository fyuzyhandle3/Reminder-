// Копирует шрифты из node_modules в www/fonts (латиница + кириллица), чтобы всё работало офлайн.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www', 'fonts');
const families = ['onest', 'geologica', 'manrope', 'jetbrains-mono'];
const keep = /-(latin|latin-ext|cyrillic|cyrillic-ext)-wght-normal\.woff2/;

fs.mkdirSync(out, { recursive: true });
let css = '/* Сгенерировано tools/copy-fonts.js */\n';

for (const fam of families) {
  const dir = path.join(root, 'node_modules', '@fontsource-variable', fam);
  const src = fs.readFileSync(path.join(dir, 'index.css'), 'utf8');
  const dst = path.join(out, fam);
  fs.mkdirSync(dst, { recursive: true });
  for (const block of src.split('@font-face').slice(1)) {
    const m = block.match(/url\(\.\/files\/([^)]+)\)/);
    if (!m || !keep.test(m[1])) continue;
    fs.copyFileSync(path.join(dir, 'files', m[1]), path.join(dst, m[1]));
    css += '@font-face' + block.replace(/\/\*[^*]*\*\/\s*$/, '').replace(`./files/${m[1]}`, `./${fam}/${m[1]}`).trimEnd() + '\n';
  }
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);
console.log('fonts →', out);
