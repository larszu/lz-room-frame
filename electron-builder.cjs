// electron-builder config. Signing turns on automatically when CSC_LINK + CSC_KEY_PASSWORD
// are set; without them the build is unsigned. The packaged package.json must not say
// `type: module` (the CommonJS entry would not load) – extraMetadata sets commonjs.
const { anwenden } = require('./scripts/signierung.cjs');
const { copyFileSync, existsSync } = require('node:fs');
const path = require('node:path');

// ffmpeg is the GPLv3 build of scripts/ffmpeg-builds.json (scripts/ffmpeg-fetch.mjs), licence
// texts and notices come from scripts/notices.mjs. afterPack refuses a package without them:
// electron-builder would skip a missing folder silently and ship the app without its licences.
const FFMPEG = { mac: 'vendor/ffmpeg/darwin-arm64', win: 'vendor/ffmpeg/win32-x64', linux: 'vendor/ffmpeg/linux-x64' };
const resources = (os) => [
  { from: 'docs/integrations', to: 'integrations' },
  { from: FFMPEG[os], to: 'ffmpeg', filter: ['ffmpeg', 'ffmpeg.exe', 'BUILD-INFO.txt'] },
  { from: 'vendor/legal', to: 'legal' },
];

// Electron's own licence texts go into legal/ before the resources are copied. On macOS they sit
// next to the .app in the extracted zip; electron-builder 26.18 moves them into its Resources first.
function afterExtract(ctx) {
  const orte = [ctx.appOutDir, path.join(ctx.appOutDir, 'Electron.app', 'Contents', 'Resources')];
  for (const [from, to] of [['LICENSE', 'LICENSE.electron.txt'], ['LICENSE.electron.txt', 'LICENSE.electron.txt'], ['LICENSES.chromium.html', 'LICENSES.chromium.html']]) {
    for (const ort of orte) {
      const f = path.join(ort, from);
      if (existsSync(f)) copyFileSync(f, path.join(__dirname, 'vendor', 'legal', to));
    }
  }
}

function afterPack(ctx) {
  const res = ctx.electronPlatformName === 'darwin' ? path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.app`, 'Contents', 'Resources') : path.join(ctx.appOutDir, 'resources');
  const exe = ctx.electronPlatformName === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  for (const f of [path.join('ffmpeg', exe), path.join('legal', 'LICENSE.txt'), path.join('legal', 'THIRD-PARTY-NOTICES.txt'), path.join('legal', 'LICENSES.chromium.html'), path.join('legal', 'LICENSE.electron.txt'), path.join('legal', 'ffmpeg', 'GPL-3.0.txt'), path.join('legal', 'ffmpeg', 'SOURCE.txt')]) {
    if (!existsSync(path.join(res, f))) throw new Error(`${f} fehlt im Paket – zuerst node scripts/ffmpeg-fetch.mjs <ziel> und node scripts/notices.mjs`);
  }
}

const basis = {
  appId: 'de.zumpelars.lzroomframe',
  productName: 'LZ Room Frame',
  copyright: `Copyright © ${new Date().getFullYear()} Lars Zumpe`,
  directories: { output: 'release', buildResources: 'build' },
  // App icon from larszu/lz-icons; named per platform so a rename does not fall out silently.
  icon: 'build/icon.png',
  files: ['dist/**/*', 'electron/**/*', 'helpers/bin/**/*', '!helpers/bin/*.{obj,lib,exp}', 'package.json'],
  extraMetadata: { type: 'commonjs', main: 'electron/main.cjs' },
  // helpers and ffmpeg must be real files outside the archive to be started
  asarUnpack: ['helpers/bin/**'],
  npmRebuild: false,
  afterExtract,
  afterPack,
  mac: {
    extraResources: resources('mac'),
    icon: 'build/icon.icns',
    category: 'public.app-category.video',
    target: [{ target: 'dmg' }, { target: 'zip' }],
    // Ohne Zertifikat kein Hardened Runtime: anwenden() signiert dann nur ad hoc,
    // und ad hoc + Hardened Runtime ohne Entitlements startet die App nicht sauber.
    // Mit Developer-ID-Secrets setzt anwenden() hardenedRuntime samt Entitlements.
    hardenedRuntime: false,
    extendInfo: {
      NSCameraUsageDescription: 'LZ Room Frame rahmt die Personen im Kamerabild.',
      NSMicrophoneUsageDescription: 'Das Raummikrofon hilft zu erkennen, wer spricht.',
      NSLocalNetworkUsageDescription: 'Steuerung durch Crestron, Q-SYS und NDI im lokalen Netz.',
    },
  },
  win: { target: [{ target: 'nsis', arch: ['x64'] }], extraResources: resources('win'), icon: 'build/icon.ico' },
  nsis: { license: 'vendor/legal/LICENSE.txt', oneClick: false, allowToChangeInstallationDirectory: true, perMachine: false },
  linux: { extraResources: resources('linux'), target: [{ target: 'AppImage' }, { target: 'deb' }], category: 'AudioVideo', maintainer: 'Lars Zumpe', icon: 'build/icon.png' },
  // the virtual camera; the app loads it with one click (pkexec)
  deb: { recommends: ['v4l2loopback-dkms'] },
  publish: [{ provider: 'github', owner: 'larszu', repo: 'lz-room-frame', releaseType: 'draft' }],
};

// Signierung aus lz-lizenz/docs/signierung.md: ohne Zertifikat ad hoc (ein nicht
// versiegeltes Bundle gilt auf Apple Silicon als beschaedigt), mit Developer-ID-Secrets
// Hardened Runtime, Entitlements und Notarisierung.
module.exports = anwenden(basis, { entitlements: 'build/entitlements.mac.plist' });
