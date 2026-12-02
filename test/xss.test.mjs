// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, in print, study and preview, in every theme;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPrint, renderPreview } from '../skills/flashcard-md/scripts/lib/render.mjs';
import { renderStudy } from '../skills/flashcard-md/scripts/lib/study.mjs';
import { toAnki } from '../skills/flashcard-md/scripts/lib/anki.mjs';
import { THEME_IDS } from '../skills/flashcard-md/scripts/themes/index.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</template><script>alert(1)</script>',
  '<b onmouseover=alert(1)>x^2</b>',
  '{{c1::<img src=x onerror=alert(1)>::"><svg onload=1>}}',
  '&lt;script&gt; already escaped &amp; stays text',
];
const DECK_FIELDS = ['title', 'subtitle'];
const CARD_FIELDS = ['front', 'back', 'hint', 'note', 'alt', 'tags'];
const RENDERERS = {
  print: (d, theme) => renderPrint(d, { theme }),
  fold: (d, theme) => renderPrint(d, { theme, layout: 'fold' }),
  study: (d, theme) => renderStudy(d, { theme }),
  preview: (d, theme) => renderPreview(d, { themes: [theme], cards: 3 }),
};

/** The only <script> in a page is the engine's own; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const names = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(names, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(names, /javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(svg|iframe)\b|<b on/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<img\b(?![^>]*class="face-img")/i, `${label}: injected img`);
  assert.doesNotMatch(html, /\ssrc="javascript:/i, `${label}: javascript: src`);
  assert.equal((html.match(/<\/template>/g) || []).length, (html.match(/<template\b/g) || []).length, `${label}: template closed early`);
}

function deckWith(where, field, value) {
  const card = { front: 'Front', back: 'Back', tags: ['t'] };
  const d = { title: 'T', cards: [card, { front: 'Two', back: 'Second' }] };
  if (where === 'deck') d[field] = value;
  else if (field === 'tags') card.tags = [value.slice(0, 32)];
  else if (field === 'alt') Object.assign(card, { image: 'https://example.org/a.png', alt: value });
  else if (field === 'back' && value.includes('{{c')) card.back = value.replace(/\{\{c1::|\}\}/g, '');
  else card[field] = value;
  return d;
}

test('attack strings in every field, theme and output are escaped', () => {
  for (const attack of ATTACKS) {
    const cases = [...DECK_FIELDS.map((f) => ['deck', f]), ...CARD_FIELDS.map((f) => ['card', f])];
    for (const [where, field] of cases) {
      const d = deckWith(where, field, attack);
      for (const theme of THEME_IDS) {
        for (const [name, render] of Object.entries(RENDERERS)) assertSafe(render(d, theme), `${field}/${theme}/${name}: ${attack}`);
      }
    }
  }
});

test('the lang attribute and image src cannot break out of their quotes', () => {
  const html = renderPrint({ title: 'T', lang: 'en" onload="alert(1)', cards: [{ front: 'a', back: 'b' }] });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
  const img = renderPrint({ title: 'T', cards: [{ front: 'a', back: 'b', image: 'https://x.org/a.png?"onerror="alert(1)', alt: 'a' }] });
  assertSafe(img, 'image');
  const bad = renderPrint({ title: 'T', cards: [{ front: 'a', back: 'b', image: 'javascript:alert(1)', alt: 'a' }] });
  assert.doesNotMatch(bad, /javascript:/);
});

test('Anki export keeps HTML escaped and rows intact', () => {
  const tsv = toAnki({ title: 'T\tx\ny', cards: [{ front: '<script>a</script>\tb', back: 'c\nd', tags: ['a\tb'] }] });
  assert.doesNotMatch(tsv, /<script/);
  const lines = tsv.slice(0, -1).split('\n');
  assert.equal(lines.length, 6);
  assert.equal(lines[5].split('\t').length, 4);
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '^', '_', '{{c1::', '}}', '::', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    // Cloze marks in random text are often unbalanced; keep them out of the front.
    const front = text(20).replace(/\{\{c1::/g, '{{');
    const d = { title: text(12), subtitle: text(10), cards: [{ front: front.trim() || 'x', back: text(30).trim() || 'y', hint: text(8), note: text(10), tags: [text(5).slice(0, 30).trim() || 't'] }] };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderPrint(d, { theme }), `case ${i}`);
      assertSafe(renderStudy(d, { theme }), `case ${i} study`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, deck ${JSON.stringify(d)})`;
      throw e;
    }
  }
});
