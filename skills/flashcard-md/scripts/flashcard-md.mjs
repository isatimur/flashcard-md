#!/usr/bin/env node
// flashcard-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { parseDeck, formatOf, titleFromFile, inlineImages } from './lib/parse.mjs';
import { renderPrint, renderPreview, settings } from './lib/render.mjs';
import { renderStudy } from './lib/study.mjs';
import { toAnki } from './lib/anki.mjs';
import { expandCards } from './lib/cards.mjs';
import { planSheet, SIZES, SIZE_IDS, PAPERS, PAPER_IDS, DUPLEX, LAYOUTS, DEFAULT_SIZE, DEFAULT_PAPER } from './lib/layout.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `flashcard-md ${VERSION}: notes to double-sided study cards

Usage:
  flashcard-md validate <deck>
  flashcard-md render   <deck> [--theme <id>] [--size 3x5|a7|business] [--paper a4|letter]
                               [--duplex long|short] [--layout duplex|fold] [--per 8|10] [--out deck.html]
  flashcard-md study    <deck> [--theme <id>] [--out deck-study.html]
  flashcard-md anki     <deck> [--out deck.tsv]
  flashcard-md preview  <deck> [--themes a,b,c] [--size <id>] [--out deck-previews.html]
  flashcard-md convert  <notes.md|.txt|.csv|.tsv> [--out deck.json]
  flashcard-md pdf      <deck.html> [--out deck.pdf]      (needs Playwright)
  flashcard-md themes   [--json]
  flashcard-md help | --version

A deck is a .json file, or notes: a .md or .txt list ("Q:" and "A:" lines,
or "front | back" rows), or a .csv or .tsv file (front, back, tags, hint).

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Sizes:  ${SIZE_IDS.join(', ')} (default ${DEFAULT_SIZE})
Paper:  ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER})
Duplex: long or short: the edge your printer flips on (default long).
Layout: duplex (fronts and backs on two sides) or fold (one side, fold in half).
Per:    8 or 10 cards per sheet, for --size business only (default 10).
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Read and parse a deck file in any supported format. */
export function readDeck(file) {
  if (!file) throw new UsageError('Missing the deck file (.json, .md, .txt, .csv or .tsv).');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.code === 'EISDIR' ? 'it is a folder' : e.message}`);
  }
  try {
    return parseDeck(text, formatOf(file), { title: titleFromFile(file) });
  } catch (e) {
    throw new Error(`${file} is ${e.message.startsWith('not valid JSON') ? e.message : `not readable: ${e.message}`}`);
  }
}

/** Read, validate and print warnings; throw with every error listed. */
function checked(file, { inline = true } = {}) {
  const { deck, warnings } = readDeck(file);
  const { errors, warnings: more } = validate(deck);
  for (const w of [...warnings, ...more]) process.stderr.write(`warning: ${w}\n`);
  if (!errors.length && inline) errors.push(...inlineImages(deck, path.dirname(path.resolve(file))));
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return deck;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: notes.md -> notes.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.(json|md|markdown|txt|csv|tsv|tab)$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.map(String).includes(String(value))) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function printOptions(args) {
  return {
    theme: option(args.theme, THEME_IDS, 'theme'),
    size: option(args.size, SIZE_IDS, 'size'),
    paper: option(args.paper, PAPER_IDS, 'paper'),
    duplex: option(args.duplex, DUPLEX, 'duplex'),
    layout: option(args.layout, LAYOUTS, 'layout'),
    per: option(args.per, [8, 10], 'per'),
    webfonts: !args['no-webfonts'],
  };
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const outArg = typeof args.out === 'string' ? args.out : undefined;
  switch (cmd) {
    case 'validate': {
      const deck = checked(file);
      const n = expandCards(deck).length;
      process.stdout.write(`ok: ${file} is valid: ${n} card${n === 1 ? '' : 's'}\n`);
      return;
    }
    case 'convert': {
      if (file && formatOf(file) === 'json') throw new UsageError('convert reads notes (.md, .txt, .csv, .tsv); this file is already JSON.');
      const deck = checked(file, { inline: false });
      const out = outArg || nextTo(file, '.json');
      if (path.resolve(out) === path.resolve(file)) throw new UsageError('--out must not be the input file.');
      const json = { $schema: 'https://raw.githubusercontent.com/isatimur/flashcard-md/main/schema/flashcard-md.schema.json', ...deck };
      write(out, JSON.stringify(json, null, 2) + '\n');
      process.stdout.write(`wrote ${out}: ${deck.cards.length} card${deck.cards.length === 1 ? '' : 's'}\n`);
      return;
    }
    case 'render': {
      const opts = printOptions(args);
      const deck = checked(file);
      const s = settings(deck, opts);
      if (opts.per && s.size !== 'business') throw new UsageError('--per works only with --size business.');
      const plan = planSheet(s);
      const out = outArg || nextTo(file, '.html');
      write(out, renderPrint(deck, opts));
      const n = expandCards(deck).length;
      const sheets = Math.ceil(n / plan.perSheet);
      const pages = s.layout === 'fold' ? sheets : sheets * 2;
      const how = s.layout === 'fold' ? 'print one-sided and fold' : `print two-sided, flip on ${s.duplex} edge`;
      process.stdout.write(`wrote ${out}: ${n} cards, theme ${s.theme}, ${SIZES[s.size].label}, ${plan.perSheet} per ${PAPERS[s.paper].label} sheet, ${pages} page${pages === 1 ? '' : 's'}; ${how}\n`);
      return;
    }
    case 'study': {
      const opts = printOptions(args);
      const deck = checked(file);
      const out = outArg || nextTo(file, '-study.html');
      write(out, renderStudy(deck, opts));
      process.stdout.write(`wrote ${out}: study page, ${expandCards(deck).length} cards, theme ${settings(deck, opts).theme}\n`);
      return;
    }
    case 'anki': {
      const deck = checked(file, { inline: false });
      const out = outArg || nextTo(file, '.tsv');
      write(out, toAnki(deck));
      process.stdout.write(`wrote ${out}: ${deck.cards.length} notes for Anki (File > Import)\n`);
      return;
    }
    case 'preview': {
      const opts = printOptions(args);
      let themes;
      if (typeof args.themes === 'string') {
        themes = args.themes.split(',').map((s) => s.trim()).filter(Boolean);
        for (const t of themes) option(t, THEME_IDS, 'themes');
      } else if (args.themes !== undefined) throw new UsageError(`--themes needs a list such as index,tagged,chalk`);
      const deck = checked(file);
      const out = outArg || nextTo(file, '-previews.html');
      const html = renderPreview(deck, { ...opts, themes });
      write(out, html);
      const shown = [...html.matchAll(/<figure class="preview">[\s\S]*?<figcaption><b>([^<]+)<\/b>/g)].map((m) => m[1]);
      process.stdout.write(`wrote ${out}: ${shown.length} theme preview${shown.length === 1 ? '' : 's'} (${shown.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = outArg || file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(9)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
