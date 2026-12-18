// Reminder для Windows: окно со своей иконкой на панели задач, трей,
// уведомления, автозапуск и системное «стекло» (акрил) на Windows 11.
const { app, BrowserWindow, Tray, Menu, nativeImage, protocol, net, ipcMain, shell, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const APP_ID = 'com.fyuzyhandle3.reminder';
const WWW = path.join(__dirname, '..', 'www');
const ICON = path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png');

// своя схема app:// — стабильный адрес для данных и ES-модулей
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

// без этого Windows группирует окно под иконкой Electron и не показывает уведомления
app.setAppUserModelId(app.isPackaged ? APP_ID : process.execPath);
app.setName('Reminder');

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win = null;
let tray = null;
let quitting = false;

const cfgFile = () => path.join(app.getPath('userData'), 'window.json');
const readCfg = () => {
  try {
    return JSON.parse(fs.readFileSync(cfgFile(), 'utf8'));
  } catch {
    return {};
  }
};
const cfg = Object.assign({ closeToTray: true, dark: false, material: 'none' }, readCfg());
const saveCfg = () => {
  try {
    fs.writeFileSync(cfgFile(), JSON.stringify(cfg));
  } catch {}
};

const winSupportsMaterial = () => {
  if (process.platform !== 'win32') return false;
  const build = Number((require('os').release().split('.')[2]) || 0);
  return build >= 22621; // Windows 11 22H2+
};

function validBounds(b) {
  if (!b) return null;
  const visible = screen.getAllDisplays().some((d) => {
    const a = d.workArea;
    return b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 80;
  });
  return visible ? b : null;
}

function overlay(dark) {
  return { color: '#00000000', symbolColor: dark ? '#e8e8e6' : '#1a1a1a', height: 38 };
}

function createWindow() {
  const b = validBounds(cfg.bounds);
  const useMaterial = cfg.material === 'acrylic' && winSupportsMaterial();
  win = new BrowserWindow({
    width: b?.width || 1320,
    height: b?.height || 860,
    x: b?.x,
    y: b?.y,
    minWidth: 400,
    minHeight: 560,
    show: false,
    title: 'Reminder',
    icon: ICON,
    backgroundColor: useMaterial ? '#00000000' : cfg.dark ? '#0a0a0b' : '#f2f2f0',
    backgroundMaterial: useMaterial ? 'acrylic' : undefined,
    titleBarStyle: 'hidden',
    titleBarOverlay: overlay(cfg.dark),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false, // напоминания и звук работают, даже когда окно свёрнуто
      autoplayPolicy: 'no-user-gesture-required', // звук запуска без клика
    },
  });
  if (cfg.maximized) win.maximize();

  win.loadURL('app://reminder/index.html');
  win.once('ready-to-show', () => {
    if (!process.argv.includes('--hidden')) win.show();
  });

  const remember = () => {
    if (!win || win.isMinimized()) return;
    cfg.maximized = win.isMaximized();
    if (!cfg.maximized) cfg.bounds = win.getBounds();
    saveCfg();
  };
  win.on('resize', remember);
  win.on('move', remember);

  win.on('close', (e) => {
    remember();
    if (!quitting && cfg.closeToTray) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on('closed', () => (win = null));

  // внешние ссылки — в браузере
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) e.preventDefault();
  });
}

function show(route) {
  if (!win) createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  if (route) win.webContents.send('command', route);
}

function createTray() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'tray.png'));
  img.addRepresentation({ scaleFactor: 2, buffer: fs.readFileSync(path.join(__dirname, 'tray@2x.png')) });
  tray = new Tray(img);
  tray.setToolTip('Reminder');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Открыть Reminder', click: () => show() },
      { type: 'separator' },
      { label: 'Сегодня', click: () => show('today') },
      { label: 'Трекер', click: () => show('tracker') },
      { label: 'План', click: () => show('plan') },
      { label: 'Новая задача', click: () => show('new-task') },
      { type: 'separator' },
      {
        label: 'Выход',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
  tray.on('click', () => (win && win.isVisible() && win.isFocused() ? win.hide() : show()));
}

/* ───────── мост для страницы ───────── */
ipcMain.on('appearance', (e, { dark, material, bg }) => {
  if (!win) return;
  cfg.dark = !!dark;
  const want = material === 'acrylic' && winSupportsMaterial() ? 'acrylic' : 'none';
  if (want !== cfg.material) {
    cfg.material = want;
    try {
      win.setBackgroundMaterial(want);
    } catch {}
  }
  win.setBackgroundColor(want === 'acrylic' ? '#00000000' : bg || (dark ? '#0a0a0b' : '#f2f2f0'));
  try {
    win.setTitleBarOverlay(overlay(dark));
  } catch {}
  saveCfg();
});
ipcMain.on('progress', (e, p) => {
  // прогресс дня на кнопке в панели задач — тонкая полоса, пока день не закрыт
  if (!win) return;
  win.setProgressBar(p > 0 && p < 1 ? p : -1, { mode: 'normal' });
});
ipcMain.on('autostart', (e, on) => {
  if (!app.isPackaged) return;
  app.setLoginItemSettings({ openAtLogin: !!on, args: ['--hidden'] });
});
ipcMain.on('closeToTray', (e, on) => {
  cfg.closeToTray = !!on;
  saveCfg();
});
ipcMain.on('focus', () => show());
ipcMain.on('flash', () => win && !win.isFocused() && win.flashFrame(true));
ipcMain.handle('supportsMaterial', () => winSupportsMaterial());

app.on('second-instance', () => show());
app.on('before-quit', () => (quitting = true));

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url);
    const file = path.normalize(path.join(WWW, decodeURIComponent(pathname)));
    if (!file.startsWith(WWW)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
  createTray();
  win.on('focus', () => win.flashFrame(false));
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !cfg.closeToTray) app.quit();
});
app.on('activate', () => show());
