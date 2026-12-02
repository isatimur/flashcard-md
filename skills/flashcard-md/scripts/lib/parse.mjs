// Read a deck from JSON, or from plain notes: a text or Markdown list, CSV or TSV.
//
// Notes format (.txt, .md):
//   # Deck title                 the first heading names the deck
//   theme: chalk                 deck options, before the first card
//   ## Verbs                     a section heading tags the cards below it
//   Q: falar                     a question...
//   A: to speak                  ...and its answer; more lines continue it
//   Hint: -ar verb               optional: Hint:, Note:, Tags:, Image:, Alt:
//   comer | to eat | verbs       a row: front | back | tags | hint
//   The {{c1::heart}} pumps.     a line with a cloze is a card on its own
//
// CSV and TSV: front, back, tags, hint, note, image, alt. A header row is optional.
// Lines such as "# theme: tagged" before the first row set deck options.

import fs from 'node:fs';
import path from 'node:path';

const OPTION_KEYS = ['title', 'subtitle', 'lang', 'theme', 'size', 'paper', 'duplex', 'layout', 'per'];
const FIELD_KEYS = {
  q: 'front', question: 'front', front: 'front',
  a: 'back', answer: 'back', back: 'back',
  h: 'hint', hint: 'hint',
  n: 'note', note: 'note',
  t: 'tags', tags: 'tags',
  img: 'image', image: 'image',
  alt: 'alt',
};
const HEAD = /^(#{1,6})\s+(.*)$/;
const KEY_LINE = /^([A-Za-z]+)\s*:\s?(.*)$/;
const BULLET = /^(?:[-*+•]|\d+[.)])\s+/;
const SEPARATOR = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;

/** Split "a, b; #c" into tags. */
export function splitTags(text) {
  return String(text ?? '')
    .split(/[,;]/)
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean);
}

/** Split a table row on | but not on \|. */
function splitRow(line) {
  const cells = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\' && line[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (line[i] === '|') {
      cells.push(cur);
      cur = '';
    } else cur += line[i];
  }
  cells.push(cur);
  if (/^\s*\|/.test(line)) cells.shift();
  if (/(^|[^\\])\|\s*$/.test(line)) cells.pop();
  return cells.map((c) => c.trim());
}

const isHeaderRow = (cells) => /^(front|question|q|term|word)$/i.test(cells[0] || '') && /^(back|answer|a|definition|meaning)$/i.test(cells[1] || '');

function rowCard(cells, section) {
  const [front = '', back = '', tags = '', hint = ''] = cells;
  const card = { front, back };
  const t = [...(section ? [section] : []), ...splitTags(tags)];
  if (t.length) card.tags = [...new Set(t)];
  if (hint) card.hint = hint;
  return card;
}

/** Parse notes into a deck. Returns { deck, warnings }. */
export function parseNotes(text, { title } = {}) {
  const deck = {};
  const cards = [];
  const warnings = [];
  let section = '';
  let card = null;
  let field = null;
  const flush = () => {
    if (card) {
      if (section && !card.tags) card.tags = [section];
      cards.push(card);
    }
    card = null;
    field = null;
  };
  const lines = String(text ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
  let inFence = false;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (/^```/.test(line)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    if (!line) {
      field = null;
      return;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line) || /^<!--.*-->$/.test(line)) return;
    const head = line.match(HEAD);
    if (head) {
      flush();
      if (head[1].length === 1 && !deck.title && !cards.length) deck.title = head[2].trim();
      else section = head[2].trim();
      return;
    }
    const kv = line.match(KEY_LINE);
    if (kv) {
      const key = kv[1].toLowerCase();
      if (!card && !cards.length && OPTION_KEYS.includes(key) && !FIELD_KEYS[key]) {
        const v = kv[2].trim();
        deck[key] = key === 'per' && /^\d+$/.test(v) ? Number(v) : v;
        return;
      }
      const f = FIELD_KEYS[key];
      if (f) {
        if (f === 'front') {
          flush();
          card = { front: kv[2].trim() };
          field = 'front';
        } else if (!card) {
          warnings.push(`line ${i + 1}: "${kv[1]}:" comes before any "Q:"; it was skipped`);
        } else if (f === 'tags') {
          card.tags = [...new Set([...(section ? [section] : []), ...splitTags(kv[2])])];
          field = null;
        } else {
          card[f] = kv[2].trim();
          field = ['back', 'note', 'hint'].includes(f) ? f : null;
        }
        return;
      }
    }
    const body = line.replace(BULLET, '');
    if (body.includes('|') && !SEPARATOR.test(line)) {
      const cells = splitRow(body);
      const next = (lines[i + 1] || '').trim();
      if (SEPARATOR.test(next) || isHeaderRow(cells)) return;
      if (cells.length >= 2 && cells[0]) {
        flush();
        cards.push(rowCard(cells, section));
        return;
      }
    }
    if (SEPARATOR.test(line)) return;
    if (card && field) {
      card[field] = `${card[field] || ''}\n${line}`.replace(/^\n/, '');
      return;
    }
    if (/\{\{c\d+::/.test(body)) {
      flush();
      cards.push(section ? { front: body, tags: [section] } : { front: body });
      return;
    }
    warnings.push(`line ${i + 1}: not a card ("${line.slice(0, 40)}"); use "Q:" and "A:", or "front | back"`);
  });
  flush();
  if (!deck.title && title) deck.title = title;
  return { deck: { ...deck, cards }, warnings };
}

/** RFC 4180 CSV (or TSV) to rows of cells. */
export function parseCsv(text, delimiter = ',') {
  const src = String(text ?? '').replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (quoted) throw new Error('a quoted cell is not closed; check the quotes');
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const CSV_COLUMNS = ['front', 'back', 'tags', 'hint', 'note', 'image', 'alt'];
const CSV_ALIASES = { question: 'front', q: 'front', term: 'front', word: 'front', answer: 'back', a: 'back', definition: 'back', meaning: 'back', tag: 'tags', picture: 'image' };

/** Parse CSV or TSV rows into a deck. Returns { deck, warnings }. */
export function parseTable(text, { delimiter = ',', title } = {}) {
  // Lines such as "# theme: tagged" at the top set deck options.
  const options = {};
  const lines = String(text ?? '').replace(/^﻿/, '').split(/\r\n?|\n/);
  let start = 0;
  for (; start < lines.length; start++) {
    const line = lines[start].trim();
    if (!line) continue;
    const m = line.match(/^#\s*([A-Za-z]+)\s*:\s*(.*)$/);
    if (!m || !OPTION_KEYS.includes(m[1].toLowerCase())) break;
    const key = m[1].toLowerCase();
    const v = m[2].trim();
    options[key] = key === 'per' && /^\d+$/.test(v) ? Number(v) : v;
  }
  const rows = parseCsv(lines.slice(start).join('\n'), delimiter);
  const warnings = [];
  let columns = CSV_COLUMNS;
  if (rows.length && isHeaderRow(rows[0].map((c) => c.trim()))) {
    columns = rows.shift().map((c) => {
      const k = c.trim().toLowerCase();
      return CSV_ALIASES[k] || k;
    });
    columns.forEach((c, i) => {
      if (!CSV_COLUMNS.includes(c)) warnings.push(`column ${i + 1} "${c}" is not a card field; it was skipped`);
    });
  }
  const cards = rows.map((cells) => {
    const card = {};
    columns.forEach((col, i) => {
      const v = (cells[i] ?? '').trim();
      if (!v || !CSV_COLUMNS.includes(col)) return;
      if (col === 'tags') card.tags = splitTags(v);
      else card[col] = v.replace(/\\n/g, '\n');
    });
    return card;
  });
  return { deck: { title, ...options, cards }, warnings };
}

/** "world-capitals_v2" -> "World capitals v2". */
export function titleFromFile(file) {
  const base = path.basename(String(file)).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return base ? base[0].toUpperCase() + base.slice(1) : 'Flashcards';
}

/** The input format, from the file extension. */
export function formatOf(file) {
  const ext = path.extname(String(file)).toLowerCase();
  if (ext === '.json') return 'json';
  if (ext === '.csv') return 'csv';
  if (ext === '.tsv' || ext === '.tab') return 'tsv';
  return 'notes';
}

/** Parse deck text in a given format. Returns { deck, warnings }. */
export function parseDeck(text, format, { title } = {}) {
  if (format === 'json') {
    try {
      return { deck: JSON.parse(String(text).replace(/^﻿/, '')), warnings: [] };
    } catch (e) {
      throw new Error(`not valid JSON: ${e.message}`);
    }
  }
  if (format === 'csv') return parseTable(text, { delimiter: ',', title });
  if (format === 'tsv') return parseTable(text, { delimiter: '\t', title });
  return parseNotes(text, { title });
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };

/**
 * Inline local image files as data: URIs, so the HTML works on its own.
 * Paths are relative to the deck file. Returns the problems it finds.
 */
export function inlineImages(deck, baseDir) {
  const problems = [];
  for (const [i, card] of (deck.cards || []).entries()) {
    if (!card || typeof card.image !== 'string' || /^(https?:|data:)/i.test(card.image)) continue;
    const file = path.resolve(baseDir, card.image);
    try {
      const ext = path.extname(file).slice(1).toLowerCase();
      const buf = fs.readFileSync(file);
      card.image = `data:${MIME[ext]};base64,${buf.toString('base64')}`;
    } catch (e) {
      problems.push(`card ${i + 1}: cannot read the image ${card.image}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
    }
  }
  return problems;
}
