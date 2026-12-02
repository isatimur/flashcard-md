// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/flashcard-md/scripts/flashcard-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'flashcard-md.mjs');
const ENGINE = path.join(root, 'skills', 'flashcard-md', 'scripts', 'flashcard-md.mjs');
const ex = (f) => path.join(root, 'examples', f);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flashcard-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const out = (name) => path.join(tmp, 'out', name);

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.deepEqual(list.map((t) => t.id), ['index', 'tagged', 'kanso', 'chalk', 'picture']);
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', ex('chemistry-basics.json')]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid: 12 cards/);
  assert.match(run(['validate', ex('cell-biology-cloze.json')]).stdout, /13 cards/, 'cloze numbers count as cards');
  const bad = run(['validate', write('bad.json', { title: '', cards: [{ front: 'a' }], theme: 'neon' })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + '{"title":"T","cards":[{"front":"a","back":"b"}]}')]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('notes and CSV files work directly; convert writes JSON', () => {
  assert.equal(run(['validate', ex('portuguese-market.md')]).status, 0);
  assert.equal(run(['validate', ex('world-capitals.csv')]).status, 0);
  const notes = write('verbs.md', 'Q: falar\nA: to speak\n\ncomer | to eat\n');
  const r = run(['convert', notes]);
  assert.equal(r.status, 0, r.stderr);
  const json = JSON.parse(fs.readFileSync(path.join(tmp, 'verbs.json'), 'utf8'));
  assert.equal(json.title, 'Verbs');
  assert.equal(json.cards.length, 2);
  assert.equal(run(['convert', ex('chemistry-basics.json')]).status, 2);
});

test('render writes the sheets; size, paper, duplex, layout and per apply', () => {
  const file = out('caps.html');
  const r = run(['render', ex('world-capitals.csv'), '--paper', 'letter', '--duplex', 'short', '--per', '8', '--out', file]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /20 cards, theme tagged, Business card, 3.5 × 2 in, 8 per US Letter sheet, 6 pages; print two-sided, flip on short edge/);
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
  assert.match(html, /flip on short edge/);
  const fold = run(['render', ex('chemistry-basics.json'), '--layout', 'fold', '--size', 'a7', '--out', out('fold.html')]);
  assert.equal(fold.status, 0, fold.stderr);
  assert.match(fold.stdout, /print one-sided and fold/);
  assert.match(fs.readFileSync(out('fold.html'), 'utf8'), /class="fold"/);
});

test('render inlines local pictures, so the HTML stands alone', () => {
  const r = run(['render', ex('kids-animals.json'), '--out', out('animals.html')]);
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(out('animals.html'), 'utf8');
  assert.match(html, /src="data:image\/svg\+xml;base64,/);
  assert.doesNotMatch(html, /src="img\//);
});

test('render defaults the output next to the input file', () => {
  const input = write('deck.json', { title: 'T', cards: [{ front: 'a', back: 'b' }] });
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'deck.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('study, anki and preview write their files', () => {
  const s = run(['study', ex('arabic-english.json'), '--out', out('study.html')]);
  assert.equal(s.status, 0, s.stderr);
  assert.match(fs.readFileSync(out('study.html'), 'utf8'), /localStorage/);
  const a = run(['anki', ex('cell-biology-cloze.json'), '--out', out('cells.tsv')]);
  assert.equal(a.status, 0, a.stderr);
  assert.match(fs.readFileSync(out('cells.tsv'), 'utf8'), /^Cloze\t/m);
  const p = run(['preview', ex('chemistry-basics.json'), '--themes', 'chalk,kanso', '--out', out('prev.html')]);
  assert.equal(p.status, 0, p.stderr);
  assert.match(p.stdout, /2 theme previews \(chalk, kanso\)/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', ex('chemistry-basics.json'), '--theme', 'neon']).status, 2);
  assert.equal(run(['render', ex('chemistry-basics.json'), '--size']).status, 2);
  assert.equal(run(['render', ex('chemistry-basics.json'), '--per', '8']).status, 2, '--per needs business size');
  assert.equal(run(['preview', ex('chemistry-basics.json'), '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
