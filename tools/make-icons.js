// Иконка приложения: чёрный квадрат и «ступени» из клеток трекера.
// Генерирует все размеры для Windows (.ico), PWA, iPhone и Android.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const pngToIco = require('png-to-ico').default || require('png-to-ico');

const root = path.join(__dirname, '..');
const W = path.join(root, 'www', 'icons');
const B = path.join(root, 'build');
fs.mkdirSync(W, { recursive: true });
fs.mkdirSync(B, { recursive: true });

// Клетки 3×3: 1 — закрашена, 0 — контур. Ступени поднимаются слева направо.
const GRID = [
  [0, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];

/**
 * @param o.inset   отступ фигуры от края холста (доля)
 * @param o.radius  скругление фигуры (доля стороны фигуры)
 * @param o.mark    размер знака (доля холста)
 * @param o.ghosts  рисовать ли контурные клетки
 * @param o.bg      рисовать ли чёрную подложку
 */
function svg({ inset = 0.05, radius = 0.235, mark = 0.46, ghosts = true, bg = true, ink = '#F4F4F2', square = false } = {}) {
  const S = 1024;
  const x0 = S * inset;
  const side = S - 2 * x0;
  const rx = square ? 0 : side * radius;
  const m = S * mark;
  const gap = m * 0.075;
  const cell = (m - 2 * gap) / 3;
  const start = (S - m) / 2;
  const cr = cell * 0.1;
  const sw = cell * 0.085;
  let cells = '';
  GRID.forEach((row, r) =>
    row.forEach((v, c) => {
      const x = start + c * (cell + gap);
      const y = start + r * (cell + gap);
      if (v) cells += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${cr}" fill="${ink}"/>`;
      else if (ghosts)
        cells += `<rect x="${x + sw / 2}" y="${y + sw / 2}" width="${cell - sw}" height="${cell - sw}" rx="${cr * 0.8}" fill="none" stroke="${ink}" stroke-opacity=".34" stroke-width="${sw}"/>`;
    }),
  );
  const plate = bg
    ? `<defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#232326"/><stop offset=".55" stop-color="#0d0d0f"/><stop offset="1" stop-color="#050506"/>
        </linearGradient>
        <radialGradient id="h" cx=".5" cy="0" r=".9">
          <stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect x="${x0}" y="${x0}" width="${side}" height="${side}" rx="${rx}" fill="url(#g)"/>
      <rect x="${x0}" y="${x0}" width="${side}" height="${side}" rx="${rx}" fill="url(#h)"/>
      <rect x="${x0 + 3}" y="${x0 + 3}" width="${side - 6}" height="${side - 6}" rx="${Math.max(0, rx - 3)}" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="5"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}">${plate}${cells}</svg>`;
}

const png = (s, size) => sharp(Buffer.from(s), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
const write = async (file, s, size) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await png(s, size));
};

(async () => {
  const app = svg();
  const small = svg({ inset: 0.02, radius: 0.22, mark: 0.6, ghosts: false });
  const full = svg({ inset: 0, square: true, mark: 0.44 });
  const maskable = svg({ inset: 0, square: true, mark: 0.36 });

  // мастер-файлы
  fs.writeFileSync(path.join(W, 'icon.svg'), app);
  fs.writeFileSync(path.join(B, 'icon.svg'), app);

  // web / PWA
  await write(path.join(W, 'icon-192.png'), app, 192);
  await write(path.join(W, 'icon-512.png'), app, 512);
  await write(path.join(W, 'maskable-512.png'), maskable, 512);
  await write(path.join(W, 'apple-touch-icon.png'), full, 180);
  await write(path.join(W, 'favicon-32.png'), small, 32);

  // Windows: .ico со всеми размерами панели задач
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
  const bufs = await Promise.all(sizes.map((s) => png(s <= 32 ? small : app, s)));
  fs.writeFileSync(path.join(B, 'icon.ico'), await pngToIco(bufs));
  await write(path.join(B, 'icon.png'), app, 512);
  await write(path.join(root, 'electron', 'icon.png'), app, 256);
  fs.copyFileSync(path.join(B, 'icon.ico'), path.join(root, 'electron', 'icon.ico'));
  await write(path.join(root, 'electron', 'tray.png'), small, 32);
  await write(path.join(root, 'electron', 'tray@2x.png'), small, 64);

  // iOS: иконка без альфа-канала (иначе App Store не примет)
  const opaque = async (file, s, size) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await sharp(await png(s, size)).flatten({ background: '#0B0B0C' }).removeAlpha().png({ compressionLevel: 9 }).toFile(file);
  };
  await opaque(path.join(B, 'ios', 'AppIcon-1024.png'), full, 1024);
  const xc = path.join(root, 'ios', 'App', 'App', 'Assets.xcassets');
  if (fs.existsSync(xc)) {
    await opaque(path.join(xc, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), full, 1024);
    // заставка: знак по центру на тёмном фоне
    const splash = svg({ bg: false, mark: 0.11 });
    for (const n of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'])
      await opaque(path.join(xc, 'Splash.imageset', n), splash, 2732);
    console.log('ios icons ✓');
  }

  // Android (если проект уже создан Capacitor'ом)
  const res = path.join(root, 'android', 'app', 'src', 'main', 'res');
  if (fs.existsSync(res)) {
    const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    const fg = svg({ bg: false, mark: 0.4 });
    const round = svg({ inset: 0.04, radius: 0.5, mark: 0.42 });
    const stat = svg({ bg: false, mark: 0.84, ghosts: true, ink: '#FFFFFF' });
    for (const [d, k] of Object.entries(dens)) {
      const dir = path.join(res, `mipmap-${d}`);
      await write(path.join(dir, 'ic_launcher.png'), svg({ inset: 0.04, radius: 0.22, mark: 0.46 }), Math.round(48 * k));
      await write(path.join(dir, 'ic_launcher_round.png'), round, Math.round(48 * k));
      await write(path.join(dir, 'ic_launcher_foreground.png'), fg, Math.round(108 * k));
      await write(path.join(res, `drawable-${d}`, 'ic_stat_reminder.png'), stat, Math.round(24 * k));
    }
    // фон адаптивной иконки
    const bgXml = path.join(res, 'values', 'ic_launcher_background.xml');
    fs.writeFileSync(bgXml, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0B0B0C</color>\n</resources>\n');
    // заставка: вместо растянутых картинок Capacitor — тёмный фон и знак по центру
    for (const d of fs.readdirSync(res)) {
      const f = path.join(res, d, 'splash.png');
      if (d.startsWith('drawable') && fs.existsSync(f)) fs.unlinkSync(f);
    }
    await write(path.join(res, 'drawable-nodpi', 'splash_mark.png'), svg({ bg: false, mark: 0.92 }), 384);
    fs.writeFileSync(
      path.join(res, 'drawable', 'splash.xml'),
      `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/splash_background" />
    <item android:width="88dp" android:height="88dp" android:gravity="center">
        <bitmap android:src="@drawable/splash_mark" android:gravity="fill" android:filter="true" />
    </item>
</layer-list>
`,
    );
    fs.writeFileSync(
      path.join(res, 'values', 'reminder_colors.xml'),
      '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_background">#0B0B0C</color>\n</resources>\n',
    );
    console.log('android icons ✓');
  }
  console.log('icons ✓');
})();
