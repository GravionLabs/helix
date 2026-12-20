// The pictures of the README and the site (#1687): `pnpm screenshots [name...] [--out <dir>]` writes
// `<name>-<theme>.png` for the light and the dark theme (default folder `docs/public/screenshots`).
// `apps/helix-demo` runs in headless Chromium with a fixed start time, a seeded `Math.random`, no animation
// and a fixed window, so two runs give the same images. A failed view (also an image that did not load)
// fails the run and leaves a picture in `tmp/shots/`. The libraries must be built (`pnpm screenshots`
// does it).
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { THEMES, TIME, VIEWPORT, VIEWS } from './screenshots/views.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// A port of its own: a running `pnpm start` may show another state of the sources.
const PORT = 4299;
const URL_BASE = `http://localhost:${PORT}`;

/** The views and the output folder the arguments ask for; throws on an unknown name or option. */
export function parseArgs(args) {
  const names = [];
  let out = 'docs/public/screenshots';
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--out') {
      out = args[++i];
      if (!out) throw new Error('--out needs a folder');
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      names.push(arg);
    }
  }
  const known = VIEWS.map((v) => v.name);
  const unknown = names.filter((n) => !known.includes(n));
  if (unknown.length) {
    throw new Error(`unknown view: ${unknown.join(', ')} (${known.join(', ')})`);
  }
  return { views: names.length ? VIEWS.filter((v) => names.includes(v.name)) : VIEWS, out };
}

/** Installs Chromium when this Playwright version has none. */
function ensureBrowser() {
  if (existsSync(chromium.executablePath())) return;
  console.error('Installing Chromium for Playwright…');
  execFileSync('pnpm', ['exec', 'playwright', 'install', 'chromium'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

async function reachable() {
  try {
    return (await fetch(URL_BASE)).ok;
  } catch {
    return false;
  }
}

/** Starts the dev server of the demo; resolves with a function that stops it. */
async function startServer() {
  if (await reachable()) throw new Error(`port ${PORT} is in use`);
  const windows = process.platform === 'win32';
  const child = spawn(
    'pnpm',
    [
      'exec',
      'ng',
      'serve',
      'helix-demo',
      '--configuration=development',
      `--port=${PORT}`,
      '--live-reload=false',
      '--hmr=false',
    ],
    { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], detached: !windows, shell: windows },
  );
  let exited = false;
  child.on('exit', () => (exited = true));
  // the process group: `pnpm` and the `ng` it started
  const stop = () => {
    if (exited) return;
    if (windows) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
    else process.kill(-child.pid, 'SIGTERM');
  };
  for (let i = 0; i < 1500; i++) {
    if (await reachable()) return stop;
    if (exited) throw new Error('ng serve helix-demo exited');
    await new Promise((r) => setTimeout(r, 200));
  }
  stop();
  throw new Error(`ng serve helix-demo did not answer on ${URL_BASE}`);
}

/** Puts the theme and the state of the view into the page before the app runs. */
function prepare({ storage }) {
  for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
  // mulberry32: the sample data of the demo is the same in every run
  let seed = 1687;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function shoot(browser, view, theme, file) {
  const context = await browser.newContext({
    baseURL: URL_BASE,
    viewport: VIEWPORT,
    colorScheme: theme,
    reducedMotion: 'reduce',
    locale: 'en-US',
    timezoneId: 'UTC',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    // the clock starts at TIME and runs: with a fixed `Date.now()` Chart.js never ends its animation
    await page.clock.install({ time: new Date(TIME) });
    await page.addInitScript(prepare, { storage: view.storage ?? {} });
    await page.goto(view.path);
    await view.run(page);
    // the demo starts light whatever the system says: the top bar switches the theme
    if (theme === 'dark') {
      await page.locator('.layout-topbar-action:has(.pi-sun)').click();
      await page.locator('.layout-topbar-action:has(.pi-moon)').waitFor();
      await page.evaluate(() => document.activeElement?.blur());
      await page.mouse.move(0, 0);
    }
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    // the charts draw on a canvas and have no state to wait for
    await page.waitForTimeout(2000);
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => img.complete && !img.naturalWidth).map((img) => img.src),
    );
    if (broken.length) errors.push(`image not loaded: ${broken.join(', ')}`);
    if (errors.length) throw new Error(errors.join('; '));
    await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
  } catch (err) {
    // What the page showed when the view failed, for a look (git-ignored `tmp/`).
    const shots = join(ROOT, 'tmp/shots');
    mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: join(shots, `failed-${view.name}-${theme}.png`) }).catch(() => {});
    throw err;
  } finally {
    await context.close();
  }
}

async function main(args) {
  const { views, out } = parseArgs(args);
  const dir = resolve(ROOT, out);
  mkdirSync(dir, { recursive: true });
  ensureBrowser();
  const stop = await startServer();
  const failures = [];
  try {
    // without these, anti-aliased edges differ by a shade from run to run
    const browser = await chromium.launch({
      args: [
        '--disable-gpu',
        '--disable-partial-raster',
        '--disable-skia-runtime-opts',
        '--num-raster-threads=1',
        '--force-color-profile=srgb',
      ],
    });
    try {
      for (const view of views) {
        for (const theme of THEMES) {
          const file = join(dir, `${view.name}-${theme}.png`);
          try {
            await shoot(browser, view, theme, file);
            console.log(file);
          } catch (err) {
            failures.push(`${view.name} (${theme}): ${err.message.split('\n').slice(0, 3).join(' ')}`);
          }
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    stop();
  }
  if (failures.length) throw new Error(`${failures.length} failed:\n- ${failures.join('\n- ')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
