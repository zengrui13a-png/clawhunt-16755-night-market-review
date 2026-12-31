// verify:traces — formal gate. Honest FAIL when formal sessions are missing.
// Checks: (1) structure: 15 sessions session-01..15 webm+jsonl, version
// 5/5/5, mode/profile distribution; (2) JSONL schema + monotonic
// seq/tick/tMs; (3) drift via check-drift (ffprobe, total + 3 markers
// <=200ms decoded from WebM frames, 960x540, <=6MiB); (4) replay: header
// seed/profile + recorded inputs through the TAGGED sim reproduce result
// label/net/served/lost; (5) five outcome labels per version (actual);
// (6) commercialisation funnel events present across the set (shop, ad,
// tutorial, return gift, daily goal); (7) manifest/keyframes/review refs.
// Exit 0 only when every check passes. Requires ffmpeg + ffprobe on PATH.
// `npm run verify:traces` then runs tools/bug-checks.mjs (dual bug
// assertions across tags) chained in package.json. Full clone required.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0, passes = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  cond ? passes++ : failures++;
}
let ffprobeVersion = null, ffmpegVersion = null;
try { ffprobeVersion = execFileSync('ffprobe', ['-version'], { encoding: 'utf8' }).split('\n')[0]; } catch {}
try { ffmpegVersion = execFileSync('ffmpeg', ['-version'], { encoding: 'utf8' }).split('\n')[0]; } catch {}
check('ffmpeg+ffprobe available', !!ffprobeVersion && !!ffmpegVersion,
  [ffmpegVersion, ffprobeVersion].filter(Boolean).join(' | ') || 'ffmpeg/ffprobe not on PATH');
let manifest = null;
try {
  manifest = JSON.parse(readFileSync(join(root, 'traces/manifest.json'), 'utf8'));
  const labels = ['profit', 'loss', 'breakeven', 'high-score', 'boundary'];
  const ok = manifest.slots.length === 15 && [1, 2, 3].every(v =>
    labels.every(l => manifest.slots.some(s => s.version === `v0.${v}` && s.targetLabel === l)));
  check('manifest 15 slots, five targetLabel slots per version', ok, `${manifest.slots.length} slots`);
} catch (e) { check('manifest 15 slots, five targetLabel slots per version', false, e.message); }
const expected = Array.from({ length: 15 }, (_, i) => `session-${String(i + 1).padStart(2, '0')}`);
const missing = [];
for (const id of expected) for (const ext of ['webm', 'jsonl'])
  if (!existsSync(join(root, 'traces', `${id}.${ext}`))) missing.push(`${id}.${ext}`);
check('15 formal sessions present (webm+jsonl)', missing.length === 0,
  missing.length ? `missing ${missing.length}: ${missing.slice(0, 6).join(', ')}` : 'all present');
if (missing.length) {
  console.log(`verify:traces FAIL (${passes} pass, ${failures} fail) — formal sessions missing, gate not met`);
  process.exit(1);
}
const taggedSims = {};
function loadTaggedSim(tag) {
  if (tag in taggedSims) return taggedSims[tag];
  try {
    const tmp = mkdtempSync(join(tmpdir(), 'night-market-verify-'));
    const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256 * 1024 * 1024 });
    execFileSync('tar', ['-x', '-C', tmp], { input: tar });
    taggedSims[tag] = require(join(tmp, 'game/src/sim.js'));
    rmSync(tmp, { recursive: true, force: true });
  } catch { taggedSims[tag] = null; }
  return taggedSims[tag];
}
const versions = {}, modes = {}, profiles = {}, labelsByVersion = {};
const funnel = {};
const sessionDetails = [];
for (const id of expected) {
  const lines = readFileSync(join(root, 'traces', `${id}.jsonl`), 'utf8').trim().split('\n');
  let recs; try { recs = lines.map(l => JSON.parse(l)); } catch (e) { check(`${id} jsonl parses`, false, e.message); continue; }
  const header = recs[0], result = recs[recs.length - 1];
  const syncs = recs.filter(r => r.type === 'sync');
  let mono = true;
  for (let i = 1; i < recs.length; i++) {
    if (!(recs[i].seq > recs[i - 1].seq)) mono = false;
    if (typeof recs[i].tick !== 'number' || typeof recs[i].tMs !== 'number') mono = false;
    else if (i > 1 && (recs[i].tick < recs[i-1].tick || recs[i].tMs < recs[i-1].tMs)) mono = false;
    if (typeof recs[i].tick === 'number' && Math.abs(recs[i].tMs - recs[i].tick*1000/60) > 1) mono = false;
  }
  check(`${id} schema header/result/sync x3`, header.type === 'header' && result.type === 'result' && syncs.length === 3 && syncs.map(s=>s.marker+ '@'+s.tick).join(',') === 'match-start@0,midpoint@1800,match-end@3600',
    `header=${header.type} result=${result.type} sync=${syncs.length}`);
  check(`${id} seq/tick/tMs monotonic`, mono);
  let expectedCommit='', expectedHash='';
  try { expectedCommit = execFileSync('git',['rev-parse','--short=7',header.gameVersion],{cwd:root,encoding:'utf8'}).trim();
        expectedHash = 'sha256:'+createHash('sha256').update(execFileSync('git',['show',header.gameVersion+':game/config/'+header.gameVersion+'.json'],{cwd:root})).digest('hex'); } catch {}
  check(`${id} header fields & tag commit & config hash`, !!(header.gameVersion && expectedCommit && expectedHash && header.gitCommit===expectedCommit && header.configHash===expectedHash && typeof header.videoOffsetMs==='number' &&
    header.seed != null && header.mode && header.profile && header.strategy),
    `version=${header.gameVersion} commit=${header.gitCommit}/${expectedCommit} offset=${header.videoOffsetMs} mode=${header.mode} profile=${header.profile}`);
  versions[header.gameVersion] = (versions[header.gameVersion] || 0) + 1;
  modes[header.mode] = (modes[header.mode] || 0) + 1;
  profiles[header.profile] = (profiles[header.profile] || 0) + 1;
  (labelsByVersion[header.gameVersion] ||= {})[result.label] =
    ((labelsByVersion[header.gameVersion] || {})[result.label] || 0) + 1;
  for (const r of recs) if (r.type === 'event') funnel[r.event] = (funnel[r.event] || 0) + (r.event==='lost_patience' ? (r.n||1) : 1);
  const slot = manifest?.slots.find(s => s.session === id);
  check(`${id} manifest slot matches header/result`, !!slot && slot.version === header.gameVersion &&
    slot.mode === header.mode && slot.profile === header.profile &&
    slot.strategy === header.strategy && slot.seed === header.seed &&
    slot.actualLabel === result.label && slot.status === 'recorded',
    slot ? `target=${slot.targetLabel} actual=${result.label}` : 'no slot');
  const drift = spawnSync(process.execPath,
    [join(root, 'tools/check-drift.mjs'), join(root, 'traces', `${id}.webm`), join(root, 'traces', `${id}.jsonl`)],
    { encoding: 'utf8' });
  check(`${id} drift/size/resolution gate`, drift.status === 0, `exit=${drift.status}`);
  let driftDetail = null;
  try { driftDetail = JSON.parse(drift.stdout); } catch {}
  const markerItems = driftDetail?.checks?.markers?.items || null;
  const detail = {
    sessionId: id, version: header.gameVersion, mode: header.mode,
    strategy: header.strategy, profile: header.profile, seed: header.seed,
    label: result.label, netProfit: result.netProfit,
    sizeBytes: statSync(join(root, 'traces', `${id}.webm`)).size,
    resolution: driftDetail ? `${driftDetail.checks.resolution.w}x${driftDetail.checks.resolution.h}` : null,
    videoDurationMs: driftDetail?.videoDurationMs ?? null,
    markers: markerItems,
    totalDriftMs: driftDetail?.checks?.totalDrift?.ms ?? null,
    maxDriftMs: markerItems ? Math.max(...markerItems.map(m => m.driftMs), driftDetail?.checks?.videoOffsetMatch?.driftMs ?? 0) : null,
    replayMatch: null
  };
  sessionDetails.push(detail);
  const kfDir = join(root, 'traces', 'keyframes');
  const kfs = existsSync(kfDir) ? readdirSync(kfDir).filter(f => f.startsWith(id + '-tick') && f.endsWith('.png')) : [];
  const manifestKfsOk = Array.isArray(slot?.keyframes) && slot.keyframes.length >= 3 && new Set(slot.keyframes).size===slot.keyframes.length && slot.keyframes.every(p => p.startsWith(`traces/keyframes/${id}-tick`) && p.endsWith('.png') && existsSync(join(root,p)) && statSync(join(root,p)).size>0);
  check(`${id} keyframes >=3 & manifest paths exist`, kfs.length >= 3 && manifestKfsOk, kfs.join(', ') || 'none');
  detail.keyframes = kfs;
  const vsim = loadTaggedSim(header.gameVersion);
  if (!vsim) {
    detail.replayMatch = false;
    check(`${id} replay label/net/served/lost`, false, `tag ${header.gameVersion} sim unavailable (full clone required)`);
  } else {
    const byTick = new Map(); let dupInputTicks=0;
    for (const r of recs) if (r.type === 'input') { if (byTick.has(r.tick)) dupInputTicks++; byTick.set(r.tick, r.action); }
    check(`${id} unique input tick`, dupInputTicks===0, `duplicates=${dupInputTicks}`);
    const g = vsim.createGame(header.seed, { profile: header.profile });
    let snap = g.snapshot();
    while (!snap.done) snap = g.step(byTick.get(snap.tick) || { type: 'none' });
    const end = vsim.resultOf(snap);
    const recEvents = recs.filter(r=>r.type==='event').map(r=>r.tick+':'+r.event).join('|');
    const repEvents = (g.snapshot(true).events||[]).map(e=>e.tick+':'+e.type).join('|');
    detail.replayMatch = end.label === result.label && end.netProfit === result.netProfit &&
      end.served === result.served && end.lost === result.lost && recEvents === repEvents;
    check(`${id} replay label/net/served/lost`, detail.replayMatch,
      `replay=${end.label}/${end.netProfit}/${end.served}/${end.lost} recorded=${result.label}/${result.netProfit}/${result.served}/${result.lost} via tag ${header.gameVersion}`);
  }
}
check('version distribution 5/5/5', Object.values(versions).length === 3 &&
  Object.values(versions).every(v => v === 5), JSON.stringify(versions));
check('mode distribution (strategy-bot/scripted/keyboard-agent)', ['strategy-bot', 'scripted', 'keyboard-agent']
  .every(m => modes[m] >= 3), JSON.stringify(modes));
check('profile distribution (new_user/payer/returning_user)', ['new_user', 'payer', 'returning_user']
  .every(p => profiles[p] >= 3), JSON.stringify(profiles));
const LABELS = ['profit', 'loss', 'breakeven', 'high-score', 'boundary'];
check('five actual outcome labels in every version',
  ['v0.1', 'v0.2', 'v0.3'].every(v => LABELS.every(l => (labelsByVersion[v] || {})[l] >= 1)),
  JSON.stringify(labelsByVersion));
for (const ev of ['ad_impression', 'ad_reward', 'shop_purchase', 'shop_paywall',
  'tutorial_complete', 'return_gift_claimed', 'daily_goal_complete', 'promo']) {
  check(`commercialisation funnel event present: ${ev}`, (funnel[ev] || 0) >= 1, `count=${funnel[ev] || 0}`);
}
const reviewDir = join(root, 'review');
const reviewFiles = existsSync(reviewDir) ? readdirSync(reviewDir).filter(f => f.endsWith('.md')) : [];
const reviewCorpus = reviewFiles.map(f=>readFileSync(join(reviewDir,f),'utf8')).join('\n');
const missingRefs=[...expected.filter(id=>!reviewCorpus.includes(id)),...['v0.1','v0.2','v0.3','BUG-001','BUG-002','BUG-003','BUG-004'].filter(k=>!reviewCorpus.includes(k))];
check('review files & version/session/bug refs present', reviewFiles.length>=5 && missingRefs.length===0, missingRefs.length?`missing ${missingRefs.join(',')}`:reviewFiles.join(', '));
if (process.env.WRITE_ALIGNMENT_LOG==='1') { mkdirSync(join(root, 'logs'), { recursive: true });
writeFileSync(join(root, 'logs/alignment-check.json'), JSON.stringify({
  generatedAt: new Date().toISOString(), gitHead: execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim(), gitTags: Object.fromEntries(['v0.1','v0.2','v0.3'].map(t=>[t,execFileSync('git',['rev-parse',t],{cwd:root}).toString().trim()])), node: process.version, ffmpeg: ffmpegVersion, ffprobe: ffprobeVersion,
  gate: 'total+marker drift <=200ms decoded from WebM frames, 960x540, <=6MiB',
  note: 'per-session marker drift measured by tools/check-drift.mjs decoding the white/magenta/cyan sync flashes from the WebM frames (20fps, 50ms resolution), relative to match-start; replayMatch = recorded inputs replayed through the tagged sim reproduce result label/net/served/lost; videos recorded from the PlayCanvas entry game/index.html',
  passes, failures, versions, modes, profiles, labelsByVersion, funnel,
  maxDriftMs: sessionDetails.length ? Math.max(...sessionDetails.map(d => d.maxDriftMs ?? -1)) : null,
  sessions: sessionDetails }, null, 2) + '\n'); }
console.log(`verify:traces ${failures === 0 ? 'PASS' : 'FAIL'} (${passes} pass, ${failures} fail)`);
process.exit(failures === 0 ? 0 : 1);
