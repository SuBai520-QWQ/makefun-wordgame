// Local artifact checks; the competition's scorer and judge are server-only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from '../vendor/makefun-game.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'kinship-artifact-'));
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
};

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const stat = lstatSync(path);
    assert.ok(stat.isFile() || stat.isDirectory(), `${path}: regular files and directories only`);
    entries.push({ path, bytes: stat.isFile() ? stat.size : 0, directory: stat.isDirectory() });
    if (stat.isDirectory()) entries.push(...walk(path));
  }
  return entries;
}

try {
  const outputs = [join(scratch, 'first'), join(scratch, 'second')];
  const runtimeMs = [];
  for (const out of outputs) {
    const started = performance.now();
    execFileSync(process.execPath, [join(root, 'main.ts')], {
      cwd: root,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: out },
      timeout: 10000,
      stdio: 'pipe'
    });
    runtimeMs.push(Math.round(performance.now() - started));
    const entries = walk(out);
    assert.ok(entries.length <= 1000, 'Output entry cap');
    assert.ok(entries.reduce((sum, entry) => sum + entry.bytes, 0) <= 67108864, 'Output byte cap');
    const gameEntries = walk(join(out, 'game'));
    assert.ok(gameEntries.length <= 993, 'Game entry cap');
    assert.ok(gameEntries.reduce((sum, entry) => sum + entry.bytes, 0) <= 50331648, 'Game byte cap');
    assert.ok(gameEntries.every((entry) => Buffer.byteLength(relative(join(out, 'game'), entry.path)) <= 1000), 'Game path cap');
    const dossier = readFileSync(join(out, 'dossier.json'));
    assert.ok(dossier.length <= 1572864, 'Dossier cap');
    assert.deepEqual(dossier, Buffer.from(buildDossier(out, caps)), 'Dossier matches the unchanged house library');
    for (const folder of ['game', 'screenshots']) {
      for (const entry of walk(join(root, folder)).filter((entry) => !entry.directory)) {
        assert.deepEqual(readFileSync(entry.path), readFileSync(join(out, relative(root, entry.path))), 'Copied file matches source');
      }
    }
  }
  const dossier = readFileSync(join(outputs[0], 'dossier.json'));
  assert.deepEqual(dossier, readFileSync(join(outputs[1], 'dossier.json')), 'Fresh runs must be byte-identical');
  const gameFiles = walk(join(root, 'game')).filter((entry) => !entry.directory);
  for (const path of [...gameFiles.filter((entry) => entry.path.endsWith('.js')).map((entry) => entry.path), join(root, 'main.ts'), join(root, 'serve.ts')]) {
    execFileSync(process.execPath, ['--check', path], { stdio: 'pipe' });
  }
  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')).captures;
  assert.ok(shots.length >= 3 && shots.length <= 4);
  assert.deepEqual(readdirSync(join(root, 'screenshots')).sort(), shots.map((shot) => shot.file).sort());
  for (const shot of shots) {
    const bytes = readFileSync(join(root, 'screenshots', shot.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), shot.sha256, 'Screenshot is the raw browser capture');
    assert.ok(bytes.length <= 262144);
    assert.ok(Math.max(shot.width, shot.height) <= 1280 && Math.min(shot.width, shot.height) >= 480);
  }
  console.log(JSON.stringify({ result: 'PASS', gameSourceFiles: gameFiles.length, gameBytes: gameFiles.reduce((sum, file) => sum + file.bytes, 0), screenshotCount: shots.length, dossierBytes: dossier.length, dossierSha256: createHash('sha256').update(dossier).digest('hex'), byteIdentical: true, runtimeMs }, null, 2));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
