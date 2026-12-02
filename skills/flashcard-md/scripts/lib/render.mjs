// Render a deck to print sheets (one self-contained HTML file) or to a theme preview.
// Sheets match the paper with @page; card text shrinks to fit its face, and
// data-fit="ok" on <html> says every face fits (the print check reads it).

import { esc, langDir, hasArabic, hasCJK } from './text.mjs';
import { expandCards } from './cards.mjs';
import { planSheet, backCell, cutMarks, SIZES, PAPERS, DEFAULT_SIZE, DEFAULT_PAPER } from './layout.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

export const FACE_CSS = `
.face{position:absolute;width:var(--cw);height:var(--ch);overflow:hidden;display:flex;flex-direction:column;
  font-size:calc(var(--k) * 9pt);line-height:1.25;overflow-wrap:anywhere;text-rendering:optimizeLegibility}
.face-top{flex:none;display:flex;justify-content:space-between;align-items:flex-start;gap:.6em;min-width:0}
.face-tags{display:flex;flex-wrap:wrap;gap:.4em;min-width:0;overflow:hidden;max-height:1.9em}
.face-num{flex:none;font-variant-numeric:tabular-nums;margin-inline-start:auto}
.face-ref{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.face-body{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.face-fit{max-width:100%;text-align:center;font-size:calc(var(--scale, 1) * 1em)}
.face-fit>*{text-align:match-parent}
.face-img{display:block;margin:0 auto .35em;max-width:100%;height:4.6em;object-fit:contain}
.img-only .face-img{height:8em;margin:0 auto}
.face-foot{flex:none;min-width:0}
.face sup,.face sub{font-size:.66em;line-height:0}
.face mark{color:inherit}
`;

const PAGE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#cdd1d6;color:#1b1e24;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px;padding:12px 20px;background:#14171c;color:#e9ebef;font-size:14px;line-height:1.4}
.bar b{font-weight:600}
.bar span{color:#a8afbb}
.bar button{margin-inline-start:auto;font:600 14px/1 system-ui,sans-serif;background:#ffe14d;color:#14171c;border:0;border-radius:6px;padding:9px 16px;cursor:pointer}
.bar button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.sheets{display:flex;flex-direction:column;align-items:center;gap:28px;padding:28px 16px 64px}
.sheet{position:relative;flex:none;width:var(--sw);height:var(--sh);background:#fff;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.12),0 16px 40px rgba(0,0,0,.16)}
.cut{position:absolute;background:#1b1e24}
.fold{position:absolute;top:0;bottom:0;width:0;border-inline-start:.3mm dashed #8a909a}
@media screen{.sheet .face{outline:1px solid rgba(20,24,30,.14);outline-offset:-1px}}
.sheet-label{position:absolute;left:0;right:0;bottom:4.6mm;text-align:center;font:500 2.3mm/1.4 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#6b717c;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12mm}
.previews{display:flex;flex-wrap:wrap;gap:40px 48px;justify-content:center;align-items:flex-start;padding:36px 20px 64px}
.preview{display:flex;flex-direction:column;gap:14px;align-items:center}
.preview .pair{display:flex;flex-direction:column;gap:14px}
.preview .face{position:relative;box-shadow:0 1px 2px rgba(0,0,0,.1),0 10px 26px rgba(0,0,0,.16)}
.preview figcaption{font:500 15px/1.35 system-ui,sans-serif;color:#1b1e24;text-align:center;max-width:var(--cw)}
.preview figcaption b{font-family:ui-monospace,"SF Mono",Menlo,monospace}
.preview figcaption span{display:block;color:#4d535e;font-weight:400;font-size:13.5px}
@media screen and (max-width:860px){.sheets{zoom:.46}.previews{zoom:.7}}
@media print{
  body{background:none}
  .bar{display:none}
  .sheets{display:block;padding:0}
  .sheet{box-shadow:none;break-after:page}
  .sheet:last-child{break-after:auto}
}`;

// Shrink each face's text in small steps until it fits. Starts a little
// large so short prompts fill the card. Runs again after web fonts load and
// before printing. Sets data-fit on <html> for the checks.
export const FIT_SCRIPT = `(function(){var MAX=1.3,MIN=0.5;function over(b,c){return c.scrollHeight>b.clientHeight+1||c.scrollWidth>b.clientWidth+1}
function fitFace(f){var b=f.querySelector('.face-body'),c=f.querySelector('.face-fit');if(!b||!c)return true;var s=MAX;f.style.setProperty('--scale',String(s));while(over(b,c)&&s>MIN){s=Math.round((s-0.04)*100)/100;f.style.setProperty('--scale',String(s));}f.setAttribute('data-scale',String(s));return !over(b,c);}
function fit(root){var bad=0;(root||document).querySelectorAll('.face').forEach(function(f){if(!fitFace(f))bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
window.flashcardFit=fit;fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){fit()});addEventListener('load',function(){fit()});addEventListener('beforeprint',function(){fit()});
var p=document.querySelector('[data-print]');if(p)p.addEventListener('click',function(){print()});})();`;

export function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

/** All deck text in one string, to choose which script fonts to load. */
function deckText(deck) {
  return [deck.title, deck.subtitle, ...(deck.cards || []).flatMap((c) => [c.front, c.back, c.hint, c.note, ...(c.tags || [])])].join(' ');
}

/** The Google Fonts link for these themes and this deck's scripts. */
export function fontLink(themes, deck) {
  const text = deckText(deck);
  const arabic = hasArabic(text);
  const cjk = hasCJK(text);
  const families = new Set();
  for (const t of themes) {
    for (const f of t.fonts || []) families.add(f);
    if (arabic) for (const f of t.arabic || []) families.add(f);
    if (cjk) for (const f of t.cjk || []) families.add(f);
  }
  if (arabic) families.add('Noto+Naskh+Arabic:wght@400;700');
  if (cjk) families.add('Noto+Sans+JP:wght@400;700');
  if (!families.size) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${[...families].map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const dirOf = (d) => (d === 'rtl' || d === 'ltr' ? d : 'auto');

/** One card face. Card fields are already escaped HTML (see cards.mjs). */
export function faceHtml(card, side, theme, pos) {
  const style = `${pos ? `left:${pos.x}mm;top:${pos.y}mm;` : ''}--tag:${card.colour};--tag-ink:${card.ink}`;
  const num = `<span class="face-num">${card.n}</span>`;
  const cls = ['face', `face-${side}`, `theme-${theme.id}`];
  if (card.cloze) cls.push('is-cloze');
  if (side === 'front') {
    if (card.image) cls.push('has-img');
    if (card.image && !card.front) cls.push('img-only');
    const tags = card.tags.map((t) => `<span class="face-tag" dir="auto">${esc(t)}</span>`).join('');
    const img = card.image ? `<img class="face-img" src="${card.image}" alt="${esc(card.alt)}">` : '';
    const text = card.front ? `<p class="face-text" dir="auto">${card.front}</p>` : '';
    const hint = card.hint ? `<div class="face-foot"><p class="face-hint" dir="auto">${card.hint}</p></div>` : '';
    return `<div class="${cls.join(' ')}" data-i="${card.n}" data-side="front" style="${style}"><div class="face-top"><span class="face-tags">${tags}</span>${num}</div><div class="face-body"><div class="face-fit" dir="${dirOf(card.frontDir)}">${img}${text}</div></div>${hint}</div>`;
  }
  // card.ref is escaped HTML with maths already (cards.mjs).
  const ref = card.ref ? `<span class="face-ref" dir="${dirOf(card.refDir)}">${card.ref}</span>` : '<span class="face-ref"></span>';
  const note = card.note ? `<p class="face-note" dir="auto">${card.note}</p>` : '';
  return `<div class="${cls.join(' ')}" data-i="${card.n}" data-side="back" style="${style}"><div class="face-top">${ref}${num}</div><div class="face-body"><div class="face-fit" dir="${dirOf(card.backDir)}"><p class="face-text" dir="auto">${card.back}</p>${note}</div></div></div>`;
}

function shell({ deck, title, themes, head = '', body, webfonts, extraCss = '', script = FIT_SCRIPT }) {
  const lang = deck.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="flashcard-md">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, deck) : ''}
<style>
${head}
${PAGE_CSS}
${FACE_CSS}
${themes.map((t) => t.css).join('\n')}
${extraCss}
</style>
</head>
<body>
${body}
<script>${script}</script>
</body>
</html>
`;
}

/** Resolve options against the deck and the defaults. */
export function settings(deck, opts = {}) {
  const theme = opts.theme || deck.theme || DEFAULT_THEME;
  const size = opts.size || deck.size || DEFAULT_SIZE;
  const paper = opts.paper || deck.paper || DEFAULT_PAPER;
  const layout = opts.layout || deck.layout || 'duplex';
  const duplex = opts.duplex || deck.duplex || 'long';
  const per = Number(opts.per || deck.per || 10);
  return { theme, size, paper, layout, duplex, per };
}

/**
 * Render print sheets. Duplex: each sheet of fronts is followed by its sheet
 * of backs, mirrored for the chosen edge. Fold: fronts and backs share one
 * page either side of a fold line.
 */
export function renderPrint(deck, opts = {}) {
  const s = settings(deck, opts);
  const theme = pickTheme(s.theme);
  const plan = planSheet({ size: s.size, paper: s.paper, layout: s.layout, per: s.per });
  const cards = expandCards(deck);
  const sheetCount = Math.max(1, Math.ceil(cards.length / plan.perSheet));
  const backs = plan.cells.map((c) => backCell(c, plan, s.duplex));
  const marks = cutMarks(plan, plan.layout === 'fold' ? [...plan.cells, ...backs] : plan.cells)
    .map((m) => `<i class="cut" style="left:${m.x}mm;top:${m.y}mm;width:${m.w || 0.2}mm;height:${m.h || 0.2}mm"></i>`)
    .join('');
  const total = sheetCount;
  const sheets = [];
  const edge = s.duplex === 'long' ? 'long' : 'short';
  for (let i = 0; i < sheetCount; i++) {
    const chunk = cards.slice(i * plan.perSheet, (i + 1) * plan.perSheet);
    const open = (side, label, inner) =>
      `<section class="sheet sheet-${side}" data-sheet="${i + 1}" data-side="${side}" aria-label="${esc(label)}">${marks}${inner}<p class="sheet-label" dir="auto">${esc(label)}</p></section>`;
    if (plan.layout === 'fold') {
      const faces = chunk.map((c, j) => faceHtml(c, 'front', theme, plan.cells[j]) + faceHtml(c, 'back', theme, backs[j])).join('');
      sheets.push(open('fold', `${deck.title} · sheet ${i + 1} of ${total} · print one-sided, fold on the dashed line, cut on the marks`, `<i class="fold" style="left:${plan.foldX}mm"></i>${faces}`));
    } else {
      const fronts = chunk.map((c, j) => faceHtml(c, 'front', theme, plan.cells[j])).join('');
      const backFaces = chunk.map((c, j) => faceHtml(c, 'back', theme, backs[j])).join('');
      sheets.push(open('front', `${deck.title} · sheet ${i + 1} of ${total} · fronts`, fronts));
      sheets.push(open('back', `${deck.title} · sheet ${i + 1} of ${total} · backs · two-sided, flip on ${edge} edge`, backFaces));
    }
  }
  const size = SIZES[s.size];
  const paper = PAPERS[s.paper];
  const how = plan.layout === 'fold'
    ? 'Print one-sided. Fold each sheet on the dashed line, glue or tape it, then cut on the marks.'
    : `Print two-sided, flip on ${edge} edge. Margins: none. Scale: 100%. Background graphics: on.`;
  const bar = `<header class="bar"><b dir="auto">${esc(deck.title)}</b>${deck.subtitle ? `<span dir="auto">${esc(deck.subtitle)}</span>` : ''}<span>${cards.length} card${cards.length === 1 ? '' : 's'} · ${esc(size.label)} · ${plan.perSheet} per ${esc(paper.label)} sheet · ${sheets.length} page${sheets.length === 1 ? '' : 's'}</span><span>${esc(how)}</span><button type="button" data-print>Print</button></header>`;
  const head = `@page{size:${plan.sw}mm ${plan.sh}mm;margin:0}
:root{--sw:${plan.sw}mm;--sh:${plan.sh}mm;--cw:${plan.cw}mm;--ch:${plan.ch}mm;--k:${plan.k}}
@media print{html,body{width:${plan.sw}mm}}`;
  return shell({ deck, title: deck.title, themes: [theme], head, body: `${bar}\n<main class="sheets">\n${sheets.join('\n')}\n</main>`, webfonts: opts.webfonts !== false });
}

/** Up to three themes to show for this deck: the deck's own, then by content. */
export function suggestThemes(deck) {
  const text = deckText(deck);
  const cards = deck.cards || [];
  const picks = [];
  const add = (id) => {
    if (id && THEMES[id] && !picks.includes(id)) picks.push(id);
  };
  add(deck.theme);
  if (cards.some((c) => c && c.image)) add('picture');
  if (hasCJK(text)) add('kanso');
  if (new Set(cards.flatMap((c) => (c && c.tags) || [])).size >= 2) add('tagged');
  for (const id of ['index', 'tagged', 'kanso', 'chalk', 'picture']) add(id);
  return picks.slice(0, 3);
}

/** The first cards in several themes side by side, front above back, for the user to pick one. */
export function renderPreview(deck, opts = {}) {
  const themes = (opts.themes || suggestThemes(deck)).map(pickTheme);
  const s = settings(deck, opts);
  const size = SIZES[s.size];
  if (!size) throw new Error(`unknown size "${s.size}"`);
  const cards = expandCards(deck).slice(0, opts.cards || 1);
  const body = themes
    .map((t) => `<figure class="preview">${cards.map((c) => `<div class="pair">${faceHtml(c, 'front', t)}${faceHtml(c, 'back', t)}</div>`).join('')}<figcaption><b>${esc(t.id)}</b> · ${esc(t.label)}<span>${esc(t.mood)}</span></figcaption></figure>`)
    .join('\n');
  const head = `:root{--cw:${size.w}mm;--ch:${size.h}mm;--k:${size.k}}`;
  return shell({ deck, title: `${deck.title} · themes`, themes, head, body: `<main class="previews">\n${body}\n</main>`, webfonts: opts.webfonts !== false });
}

export { shell };
