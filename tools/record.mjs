// Session recorder (Playwright recordVideo, real browser recording of the
// PlayCanvas entry game/index.html - the same page a buyer opens).
// Usage: node tools/record.mjs <sessionId> <seed> <mode> <strategy> <profile> <gameVersion> <gitCommit> [outDir]
// Default outDir traces/ (formal). Smoke runs pass traces/smoke (gitignored)
// and must never be presented as formal version history.
// Writes <outDir>/<sessionId>.webm + .jsonl, decodes sync markers from the
// video via tools/check-drift.mjs, extracts keyframes (start/mid/end plus
// first commercialisation event) to <outDir>/keyframes/.
// Gate (check-drift): markers decoded, total+marker drift <=200ms, <=6MiB.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const [sessionId, seedArg, mode, strategy, profile, gameVersion, gitCommit, outArg] = process.argv.slice(2);
if (!sessionId || !seedArg || !mode || !strategy || !profile || !gameVersion || !gitCommit) {
  console.error('usage: record.mjs <sessionId> <seed> <mode> <strategy> <profile> <gameVersion> <gitCommit> [outDir]');
  process.exit(2);
}
if (!/^[A-Za-z0-9_-]+$/.test(sessionId)) { console.error('bad sessionId'); process.exit(2); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, outArg || 'traces');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const rel = req.url.split('?')[0] === '/' ? 'game/index.html' : req.url.split('?')[0].replace(/^\//, '');
  try {
    const { resolve } = await import('node:path');
    const target = resolve(root, rel);
    if (!target.startsWith(resolve(root) + '/')) { res.writeHead(403); res.end('forbidden'); return; }
    const body = await readFile(target);
    res.writeHead(200, { 'content-type': types[extname(rel)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
await mkdir(join(outDir, 'raw'), { recursive: true });
await mkdir(join(outDir, 'keyframes'), { recursive: true });
const launchOpts = { args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(launchOpts);
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  recordVideo: { dir: join(outDir, 'raw'), size: { width: 960, height: 540 } },
});
const page = await context.newPage();
const q = new URLSearchParams({ seed: seedArg, mode, strategy, profile,
  session: sessionId, version: gameVersion, commit: gitCommit, autostart: '1' });
await page.goto(`http://127.0.0.1:${port}/game/index.html?${q}`);
if (mode === 'keyboard-agent') {
  // Keyboard-agent (agent on keys, not a human): the same deterministic
  // strategy policy, polled from page state and driven through real key
  // events. Applied inputs are what the JSONL records, so replay is exact
  // regardless of poll timing.
  const simKb = createRequire(import.meta.url)('../game/src/sim.js');
  const policy = simKb.createPolicy(strategy, Number(seedArg));
  const KEY = { serve: 'KeyS', restock: 'KeyR', ad: 'KeyA', promo: 'KeyP',
    buy_expansion: 'KeyB', claim_return_gift: 'KeyG' };
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return; busy = true;
    try {
      const snap = await page.evaluate(() => window.__NM__.snapshot());
      if (snap.done) { clearInterval(timer); return; }
      const action = policy(snap);
      if (action.type === 'setPrice') {
        await page.keyboard.press(action.price <= 7 ? 'Digit1' : action.price >= 15 ? 'Digit3' : 'Digit2');
      } else if (KEY[action.type]) {
        await page.keyboard.press(KEY[action.type]);
      }
    } catch { clearInterval(timer); } finally { busy = false; }
  }, 200);
  page.once('close', () => clearInterval(timer));
}
await page.waitForFunction(() => window.__NM_DONE__ === true, null, { timeout: 150000 });
await page.waitForTimeout(700);
const trace = await page.evaluate(() => window.__NM__.trace);
const videoPath = await page.video().path();
await context.close(); await browser.close(); server.close();
const webmPath = join(outDir, `${sessionId}.webm`);
const jsonlPath = join(outDir, `${sessionId}.jsonl`);
await rename(videoPath, webmPath);
const { createHash } = await import('node:crypto');
const cfgBytes = await readFile(join(root, 'game/config', `${gameVersion}.json`));
trace[0].configHash = 'sha256:' + createHash('sha256').update(cfgBytes).digest('hex');
await writeFile(jsonlPath, trace.map(r => JSON.stringify(r)).join('\n') + '\n');
const drift = spawnSync(process.execPath, [join(root, 'tools/check-drift.mjs'), webmPath, jsonlPath],
  { encoding: 'utf8' });
process.stdout.write(drift.stdout || ''); process.stderr.write(drift.stderr || '');
let driftJson = null;
try { driftJson = JSON.parse(drift.stdout); } catch { /* reported below */ }
if (driftJson?.checks?.markersDecoded?.pass && trace[0].videoOffsetMs == null) {
  trace[0].videoOffsetMs = driftJson.checks.markersDecoded.decoded[0].videoMs;
  await writeFile(jsonlPath, trace.map(r => JSON.stringify(r)).join('\n') + '\n');
  const drift2 = spawnSync(process.execPath, [join(root, 'tools/check-drift.mjs'), webmPath, jsonlPath], { encoding: 'utf8' });
  process.stdout.write(drift2.stdout || ''); process.stderr.write(drift2.stderr || '');
  drift.status = drift2.status;
  try { driftJson = JSON.parse(drift2.stdout); } catch {}
}
const keyframes = [];
if (driftJson && driftJson.checks.markersDecoded.pass) {
  const decoded = driftJson.checks.markersDecoded.decoded;
  const startMs = decoded[0].videoMs;
  const spots = [startMs + 1000, decoded[1].videoMs - 500, decoded[2].videoMs - 1000];
  const commercial = trace.find(r => r.type === 'event' &&
    ['ad_impression', 'shop_purchase', 'shop_paywall', 'tutorial_complete',
     'return_gift_claimed', 'daily_goal_complete'].includes(r.event));
  if (commercial) spots.push(startMs + commercial.tMs + 300);
  for (const videoMs of spots) {
    const tick = Math.max(0, Math.round((videoMs - startMs) / 1000 * 60));
    const file = join(outDir, 'keyframes', `${sessionId}-tick${tick}.png`);
    if (keyframes.includes(file)) continue;
    execFileSync('ffmpeg', ['-v', 'error', '-ss', String(Math.max(0, videoMs) / 1000),
      '-i', webmPath, '-frames:v', '1', '-y', file]);
    keyframes.push(file);
  }
}
const result = trace[trace.length - 1];
console.log(JSON.stringify({ ok: drift.status === 0, sessionId, seed: Number(seedArg),
  mode, strategy, profile, gameVersion, gitCommit, records: trace.length,
  label: result.label, netProfit: result.netProfit, served: result.served,
  lost: result.lost, webmPath, jsonlPath, keyframes }, null, 2));
process.exit(drift.status === 0 ? 0 : 1);
