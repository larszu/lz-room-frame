// Screenshots of every view, light and dark, small and large window – for UI reviews.
//
//   npm i --no-save playwright-core          (once; not a project dependency)
//   npx vite &                               (dev server on 4196)
//   node scripts/ui-shots.mjs <out-dir> [video-file]
//
// Starts the real Electron app with LZRF_DEV=1 and its own throw-away profile (never touches
// the installed app's settings). With a video file the camera input is that file, so people
// are detected; without one the empty states are shown.
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const out = resolve(process.argv[2] ?? 'ui-shots');
const video = process.argv[3] ? resolve(process.argv[3]) : '';
mkdirSync(out, { recursive: true });

let electronApi;
try { ({ _electron: electronApi } = await import('playwright-core')); } catch {
  console.error('playwright-core fehlt: npm i --no-save playwright-core');
  process.exit(1);
}

const profile = mkdtempSync(join(tmpdir(), 'lzrf-shots-'));
const app = await electronApi.launch({ args: ['.', `--user-data-dir=${profile}`], env: { ...process.env, LZRF_DEV: '1' } });
const page = await app.firstWindow();
await page.waitForSelector('.app');

if (video) {
  await page.evaluate((file) => {
    const key = 'lzrf.settings.v1';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}');
    s.input = { ...(s.input ?? {}), kind: 'file', file: `lzrf-media://file/${encodeURIComponent(file)}` };
    localStorage.setItem(key, JSON.stringify(s));
    localStorage.setItem('lzrf.view', 'live');
  }, video);
  await page.reload();
  await page.waitForSelector('.app');
  await page.waitForTimeout(6000); // models load, first people found
}

const sizes = { gross: [1440, 900], klein: [420, 820], mittel: [900, 760] };
const views = [
  ['live', 'Live'], ['setup', 'Einrichten'], ['pro-framing', 'Profi', 'Szenen'], ['pro-layouts', 'Profi', 'Layouts'],
  ['pro-outputs', 'Profi', 'Ausgänge'], ['pro-control', 'Profi', 'Steuerung'], ['about', 'Info'],
];

async function go([, nav, tab]) {
  const btn = page.getByRole('button', { name: nav, exact: true }).or(page.getByRole('link', { name: nav, exact: true })).first();
  await btn.click();
  if (tab) await page.getByRole('tab', { name: new RegExp(tab) }).or(page.getByRole('button', { name: new RegExp(tab) })).first().click();
  await page.waitForTimeout(500);
}

// only some views: LZRF_SHOTS_ONLY=pro-control
const only = process.env.LZRF_SHOTS_ONLY ? new RegExp(process.env.LZRF_SHOTS_ONLY) : null;
// no real network addresses in screenshots that end up in the public repo
const maskAddresses = () => page.evaluate(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeValue = n.nodeValue.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (ip) => (ip === '127.0.0.1' ? ip : '192.0.2.10'));
});

for (const scheme of ['light', 'dark']) {
  await page.evaluate((t) => { localStorage.setItem('lzrf.theme', t); }, scheme);
  await page.reload();
  await page.waitForSelector('.app');
  await page.waitForTimeout(video ? 3000 : 800);
  for (const [sizeName, [w, h]] of Object.entries(sizes)) {
    await app.evaluate(({ BrowserWindow }, [w, h]) => { BrowserWindow.getAllWindows()[0].setContentSize(w, h); }, [w, h]);
    await page.waitForTimeout(400);
    for (const v of views) {
      if (only && !only.test(v[0])) continue;
      try { await go(v); await maskAddresses(); } catch (err) { console.warn(`${v[0]}: ${err.message.split('\n')[0]}`); continue; }
      const file = join(out, `${v[0]}-${scheme}-${sizeName}.png`);
      await page.screenshot({ path: file, fullPage: false });
      if (sizeName === 'gross') {
        // the whole scrollable view as well
        const full = await page.evaluate(() => { const m = document.querySelector('.main'); return m ? m.scrollHeight : 0; });
        if (full > h) {
          await app.evaluate(({ BrowserWindow }, [w, hh]) => { BrowserWindow.getAllWindows()[0].setContentSize(w, hh); }, [w, Math.min(full + 120, 4000)]);
          await page.waitForTimeout(300);
          await page.screenshot({ path: join(out, `${v[0]}-${scheme}-ganz.png`) });
          await app.evaluate(({ BrowserWindow }, [w, h]) => { BrowserWindow.getAllWindows()[0].setContentSize(w, h); }, [w, h]);
        }
      }
    }
  }
}
await app.close();
console.log(`Screenshots in ${out}`);
