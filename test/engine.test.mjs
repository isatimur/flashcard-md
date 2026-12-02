// Engine tests: validation, notes parsing, cloze, maths, layout and duplex
// mirroring, Anki export, direction, and schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, DECK_LIMITS, CARD_LIMITS, REQUIRED, DECK_FIELDS, CARD_FIELDS } from '../skills/flashcard-md/scripts/lib/validate.mjs';
import { renderPrint, renderPreview, suggestThemes } from '../skills/flashcard-md/scripts/lib/render.mjs';
import { renderStudy } from '../skills/flashcard-md/scripts/lib/study.mjs';
import { parseDeck, parseNotes, parseTable, formatOf, inlineImages } from '../skills/flashcard-md/scripts/lib/parse.mjs';
import { maths, rich, textDir, langDir, clozeNumbers, clozeHtml, plain } from '../skills/flashcard-md/scripts/lib/text.mjs';
import { expandCards } from '../skills/flashcard-md/scripts/lib/cards.mjs';
import { toAnki } from '../skills/flashcard-md/scripts/lib/anki.mjs';
import { planSheet, backCell, flipAxis, SIZE_IDS, PAPER_IDS, DUPLEX, MARGIN } from '../skills/flashcard-md/scripts/lib/layout.mjs';
import { THEME_IDS } from '../skills/flashcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const exampleFiles = fs.readdirSync(exDir).filter((f) => /\.(json|md|csv)$/.test(f)).sort();
const loadExample = (f) => parseDeck(fs.readFileSync(path.join(exDir, f), 'utf8'), formatOf(f), { title: f }).deck;
const deck = (cards, extra = {}) => ({ title: 'T', cards, ...extra });

test('at least five examples, each valid, with Arabic, cloze, images and every theme', () => {
  assert.ok(exampleFiles.length >= 5);
  const decks = exampleFiles.map(loadExample);
  decks.forEach((d, i) => assert.deepEqual(validate(d).errors, [], exampleFiles[i]));
  const all = JSON.stringify(decks);
  assert.match(all, /\p{Script=Arabic}/u, 'an Arabic deck');
  assert.match(all, /\{\{c1::/, 'a cloze deck');
  assert.ok(decks.some((d) => d.cards.some((c) => c.image)), 'a deck with pictures');
  for (const t of THEME_IDS) assert.ok(decks.some((d) => d.theme === t), `an example uses ${t}`);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(deck([{ front: 'a', back: 'b' }])), { errors: [], warnings: [] });
  assert.match(validate({ cards: [] }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"cards" is required/);
  assert.match(validate(deck([])).errors.join(), /"cards" is empty/);
  assert.match(validate(deck([{ front: 'a' }])).errors.join(), /"back" is required/);
  assert.match(validate(deck([{ back: 'a' }])).errors.join(), /"front" is required/);
  assert.match(validate(deck([{ front: 'a', back: 'b', colour: 1 }])).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...deck([{ front: 'a', back: 'b' }]), colour: 1 }).errors.join(), /unknown field "colour"/);
  assert.match(validate(deck([{ front: 'a', back: 'b' }], { theme: 'neon' })).errors.join(), /"theme" is "neon"/);
  assert.match(validate(deck([{ front: 'a', back: 'b' }], { size: 'a6' })).errors.join(), /"size" is "a6"/);
  assert.match(validate(deck([{ front: 'a', back: 'b' }], { duplex: 'top' })).errors.join(), /"duplex"/);
  assert.match(validate(deck([{ front: 'a', back: 'b' }], { per: 8 })).errors.join(), /only with "size": "business"/);
  assert.deepEqual(validate(deck([{ front: 'a', back: 'b' }], { per: 8, size: 'business' })).errors, []);
  assert.match(validate(deck([{ front: 'a', back: 'b', tags: 'x' }])).errors.join(), /"tags" must be a list/);
  assert.match(validate(deck([{ front: 'a', back: 'b', image: 'javascript:alert(1)' }])).errors.join(), /"image" must be/);
  assert.match(validate(deck([{ front: '{{c1::a', back: '' }])).errors.join(), /unclosed cloze/);
  assert.match(validate(deck([{ front: 'a', back: '{{c1::b}}' }])).errors.join(), /cloze deletions in "front"/);
  assert.match(validate(deck([{ front: 'x'.repeat(401), back: 'b' }])).errors.join(), /401 characters; the limit is 400/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.equal(validate(deck([{ front: 'a', back: 'b', image: 'https://example.org/a.png' }])).warnings.length, 1, 'alt warning');
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate(deck([{ front: 'a', back: 'b', hint: '🌱'.repeat(120) }])).errors, []);
  assert.equal(validate(deck([{ front: 'a', back: 'b', hint: '🌱'.repeat(121) }])).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/flashcard-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/flashcard-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/flashcard-md.schema.json to skills/flashcard-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.size.enum, SIZE_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.duplex.enum, DUPLEX);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties), DECK_FIELDS);
  const card = schema.properties.cards.items.properties;
  assert.deepEqual(Object.keys(card), CARD_FIELDS);
  for (const [k, max] of Object.entries(DECK_LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
  for (const [k, max] of Object.entries(CARD_LIMITS)) assert.equal(card[k].maxLength, max, k);
});

test('notes: Q:/A: lines, rows, sections as tags, options and cloze lines', () => {
  const { deck: d, warnings } = parseNotes(`# Verbs
theme: chalk
size: business
per: 8

## Food
Q: comer
A: to eat
more of the answer
Hint: -er verb
Tags: verbs, #daily

beber | to drink | verbs | -er
- falar | to speak

The {{c1::heart}} pumps.
stray line`);
  assert.equal(d.title, 'Verbs');
  assert.equal(d.theme, 'chalk');
  assert.equal(d.per, 8);
  assert.deepEqual(d.cards[0], { front: 'comer', back: 'to eat\nmore of the answer', hint: '-er verb', tags: ['Food', 'verbs', 'daily'] });
  assert.deepEqual(d.cards[1], { front: 'beber', back: 'to drink', tags: ['Food', 'verbs'], hint: '-er' });
  assert.deepEqual(d.cards[2], { front: 'falar', back: 'to speak', tags: ['Food'] });
  assert.deepEqual(d.cards[3], { front: 'The {{c1::heart}} pumps.', tags: ['Food'] });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /not a card/);
});

test('CSV and TSV: quotes, header aliases, options, title from the file name', () => {
  const { deck: d } = parseTable('# theme: tagged\nquestion,answer,tag\n"Lisbon, PT","a ""city""",Europe\n', { title: 'Caps' });
  assert.equal(d.theme, 'tagged');
  assert.equal(d.title, 'Caps');
  assert.deepEqual(d.cards, [{ front: 'Lisbon, PT', back: 'a "city"', tags: ['Europe'] }]);
  const t = parseDeck('olá\thello\n', 'tsv', { title: 'X' }).deck;
  assert.deepEqual(t.cards, [{ front: 'olá', back: 'hello' }]);
  assert.throws(() => parseTable('"open,x\n'), /not closed/);
});

test('simple maths: ^ and _ only, escapes kept', () => {
  assert.equal(maths('H_2O'), 'H<sub>2</sub>O');
  assert.equal(maths('x^2 + 10^-3'), 'x<sup>2</sup> + 10<sup>-3</sup>');
  assert.equal(maths('SO_4^2-'), 'SO<sub>4</sub><sup>2-</sup>');
  assert.equal(maths('e^{-x} a_{ij}'), 'e<sup>-x</sup> a<sub>ij</sub>');
  assert.equal(maths('a ^ b \\^ c'), 'a ^ b ^ c');
  assert.equal(maths('snake_case_name'), 'snake_case_name');
  assert.equal(rich('<b>x^2</b>'), '&lt;b&gt;x<sup>2</sup>&lt;/b&gt;');
});

test('cloze: one card per number, blank on the front, highlight on the back', () => {
  const text = 'The {{c1::nucleus}} holds {{c2::DNA::what?}}.';
  assert.deepEqual(clozeNumbers(text), [1, 2]);
  assert.equal(clozeHtml(text, 1, 'front'), 'The <span class="cloze-gap">[…]</span> holds DNA.');
  assert.equal(clozeHtml(text, 2, 'front'), 'The nucleus holds <span class="cloze-gap">[what?]</span>.');
  assert.equal(clozeHtml(text, 1, 'back'), 'The <mark class="cloze">nucleus</mark> holds DNA.');
  assert.equal(plain(text), 'The nucleus holds DNA.');
  assert.equal(clozeHtml('{{c1::e^{-x}}} rises', 1, 'back'), '<mark class="cloze">e<sup>-x</sup></mark> rises');
  const cards = expandCards(deck([{ front: text, back: 'extra', tags: ['cell'] }, { front: 'a', back: 'b' }]));
  assert.equal(cards.length, 3);
  assert.deepEqual(cards.map((c) => c.n), [1, 2, 3]);
  assert.equal(cards[0].note, 'extra');
  assert.equal(cards[0].colour, cards[1].colour);
});

test('direction: Arabic and Hebrew faces read right to left', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('42'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const html = renderPrint(deck([{ front: 'Thank you', back: 'شكرا' }], { lang: 'ar' }));
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /data-side="back"[^>]*>.*?<div class="face-fit" dir="rtl"><p class="face-text" dir="auto">شكرا/);
  assert.match(html, /Noto\+Naskh\+Arabic/);
  const cjk = renderPrint(deck([{ front: '包丁', back: 'кухонный нож · couteau' }]));
  assert.match(cjk, /包丁/);
  assert.match(cjk, /кухонный нож · couteau/);
  assert.match(cjk, /Noto\+Sans\+JP/);
});

// Turn a back rectangle over the flip axis: where it lands seen from the front.
function turnOver(pos, plan, axis) {
  return axis === 'x' ? { x: plan.sw - pos.x - plan.cw, y: pos.y } : { x: pos.x, y: plan.sh - pos.y - plan.ch };
}
const close = (a, b) => Math.abs(a - b) < 0.02;

test('duplex: for long and short edge, every back lands behind its front', () => {
  for (const size of SIZE_IDS) {
    for (const paper of PAPER_IDS) {
      for (const per of size === 'business' ? [8, 10] : [undefined]) {
        const plan = planSheet({ size, paper, per });
        if (per) assert.equal(plan.perSheet, per, `${size}/${paper}: ${per} per sheet`);
        for (const duplex of DUPLEX) {
          const axis = flipAxis(plan.orientation, duplex);
          for (const cell of plan.cells) {
            const landed = turnOver(backCell(cell, plan, duplex), plan, axis);
            assert.ok(close(landed.x, cell.x) && close(landed.y, cell.y), `${size}/${paper}/${duplex}: cell ${cell.row},${cell.col}`);
          }
          // Cards stay inside the printer margin on both sides.
          for (const c of [...plan.cells, ...plan.cells.map((x) => backCell(x, plan, duplex))]) {
            assert.ok(c.x >= MARGIN - 0.01 && c.y >= MARGIN - 0.01 && c.x + plan.cw <= plan.sw - MARGIN + 0.01 && c.y + plan.ch <= plan.sh - MARGIN + 0.01, `${size}/${paper}: inside margins`);
          }
        }
      }
    }
  }
});

test('duplex: the flip axis follows the edge and the orientation', () => {
  assert.equal(flipAxis('portrait', 'long'), 'x');
  assert.equal(flipAxis('portrait', 'short'), 'y');
  assert.equal(flipAxis('landscape', 'long'), 'y');
  assert.equal(flipAxis('landscape', 'short'), 'x');
});

/** Read left/top of every face from rendered HTML: { 'front:1:3': {x,y} } keyed by side, sheet and card. */
function facePositions(html) {
  const out = {};
  for (const [, sheet, side, body] of html.matchAll(/<section class="sheet[^"]*" data-sheet="(\d+)" data-side="(\w+)"[^>]*>([\s\S]*?)<\/section>/g)) {
    for (const [, n, face, x, y] of body.matchAll(/data-i="(\d+)" data-side="(\w+)" style="left:([\d.]+)mm;top:([\d.]+)mm/g)) {
      out[`${face}:${sheet}:${n}`] = { x: Number(x), y: Number(y), page: side };
    }
  }
  return out;
}

test('rendered sheets: the back of card i sits behind card i on long and short edge, partial last sheet too', () => {
  const cards = Array.from({ length: 13 }, (_, i) => ({ front: `F${i + 1}`, back: `B${i + 1}` }));
  for (const size of SIZE_IDS) {
    for (const duplex of DUPLEX) {
      const opts = { size, duplex, paper: 'a4' };
      const plan = planSheet(opts);
      const axis = flipAxis(plan.orientation, duplex);
      const pos = facePositions(renderPrint(deck(cards), opts));
      for (let n = 1; n <= cards.length; n++) {
        const sheet = Math.ceil(n / plan.perSheet);
        const f = pos[`front:${sheet}:${n}`];
        const b = pos[`back:${sheet}:${n}`];
        assert.ok(f && b, `${size}/${duplex}: card ${n} has both faces`);
        assert.equal(f.page, 'front');
        assert.equal(b.page, 'back');
        const landed = turnOver(b, plan, axis);
        assert.ok(close(landed.x, f.x) && close(landed.y, f.y), `${size}/${duplex}: card ${n} back lands behind its front`);
      }
    }
  }
});

test('fold layout: one side per sheet, each back mirrors its front across the fold', () => {
  const cards = Array.from({ length: 5 }, (_, i) => ({ front: `F${i + 1}`, back: `B${i + 1}` }));
  for (const size of SIZE_IDS) {
    const plan = planSheet({ size, layout: 'fold' });
    const html = renderPrint(deck(cards), { size, layout: 'fold' });
    assert.equal((html.match(/<section class="sheet/g) || []).length, Math.ceil(5 / plan.perSheet));
    assert.match(html, /class="fold" style="left:105mm"|class="fold" style="left:148.5mm"/);
    const pos = facePositions(html);
    for (let n = 1; n <= 5; n++) {
      const sheet = Math.ceil(n / plan.perSheet);
      const f = pos[`front:${sheet}:${n}`];
      const b = pos[`back:${sheet}:${n}`];
      assert.ok(f.x + plan.cw <= plan.foldX + 0.01 && b.x >= plan.foldX - 0.01, `${size}: front left of the fold, back right`);
      assert.ok(close(plan.sw - b.x - plan.cw, f.x) && close(b.y, f.y), `${size}: card ${n} folds onto itself`);
    }
  }
});

test('print: page size, cut marks, fronts then backs, page count', () => {
  const html = renderPrint(deck(Array.from({ length: 11 }, (_, i) => ({ front: `F${i}`, back: `B${i}` }))), { size: 'business', paper: 'letter' });
  assert.match(html, /@page\{size:215.9mm 279.4mm;margin:0\}/);
  assert.ok((html.match(/class="cut"/g) || []).length >= 4 * 2);
  const sides = [...html.matchAll(/data-side="(front|back)" aria-label/g)].map((m) => m[1]);
  assert.deepEqual(sides, ['front', 'back', 'front', 'back']);
  assert.match(html, /11 cards · Business card, 3.5 × 2 in · 10 per US Letter sheet · 4 pages/);
});

test('every theme renders every example in print, study and preview', () => {
  for (const f of exampleFiles) {
    const d = loadExample(f);
    inlineImages(d, exDir);
    for (const theme of THEME_IDS) {
      const html = renderPrint(d, { theme });
      assert.match(html, new RegExp(`theme-${theme}`));
      assert.match(html, /data-fit="pending"/);
    }
    const study = renderStudy(d);
    assert.match(study, /localStorage/);
    assert.match(study, /<template id="deck">/);
    assert.equal((study.match(/class="s-pair"/g) || []).length, expandCards(d).length);
  }
});

test('preview shows three themes, picked by content', () => {
  assert.deepEqual(suggestThemes(deck([{ front: 'a', back: 'b', image: 'https://x.org/a.png' }])).slice(0, 1), ['picture']);
  assert.ok(suggestThemes(deck([{ front: '箸', back: 'chopsticks' }])).includes('kanso'));
  const html = renderPreview(deck([{ front: 'a', back: 'b' }]));
  assert.equal((html.match(/<figure class="preview">/g) || []).length, 3);
  const two = renderPreview(deck([{ front: 'a', back: 'b' }]), { themes: ['chalk', 'picture'] });
  assert.equal((two.match(/<figure class="preview">/g) || []).length, 2);
});

test('Anki TSV: headers, Basic and Cloze rows, no stray tabs or newlines', () => {
  const tsv = toAnki(deck([
    { front: 'H_2O\tx', back: 'water\nline 2', tags: ['chem lab'], hint: 'h' },
    { front: 'The {{c1::cell}} is <small>', back: 'note' },
  ]));
  assert.ok(tsv.endsWith('\n'));
  const lines = tsv.slice(0, -1).split('\n');
  assert.deepEqual(lines.slice(0, 5), ['#separator:tab', '#html:true', '#notetype column:1', '#deck:T', '#tags column:4']);
  assert.equal(lines.length, 7);
  assert.deepEqual(lines[5].split('\t'), ['Basic', 'H<sub>2</sub>O x<br><small>h</small>', 'water<br>line 2', 'chem_lab']);
  assert.deepEqual(lines[6].split('\t'), ['Cloze', 'The {{c1::cell}} is &lt;small&gt;', 'note', '']);
});

test('local images are inlined as data URIs; missing files are reported', () => {
  const d = deck([{ front: 'cat', back: 'gato', image: 'img/cat.svg', alt: 'a cat' }, { front: 'x', back: 'y', image: 'img/none.png', alt: 'x' }]);
  const problems = inlineImages(d, exDir);
  assert.match(d.cards[0].image, /^data:image\/svg\+xml;base64,/);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /card 2: cannot read the image img\/none.png/);
});
