// Text helpers: HTML escaping, text direction, simple maths and cloze deletions.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

export const hasArabic = (text) => /\p{Script=Arabic}/u.test(String(text ?? ''));
export const hasHebrew = (text) => /\p{Script=Hebrew}/u.test(String(text ?? ''));
export const hasCJK = (text) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(String(text ?? ''));

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

// Simple maths, applied to text that is already escaped:
//   x^2  10^-3  Fe^3+  H_2O  SO_4^2-  x^n  e^{-x}  a_{ij}
// A caret or underscore needs a character right before it, so "a ^ b" stays as typed.
// A backslash keeps it literal: \^ and \_.
const SIGN = '[+\\-−]';
const SIMPLE = new RegExp(`(?<=\\S)([_^])(${SIGN}?\\d+(?:${SIGN}(?![\\p{L}\\p{N}]))?|\\p{L}(?![\\p{L}\\p{N}]))`, 'gu');
const GROUP = /(?<=\S)([_^])\{([^{}]*)\}/g;
const tag = (op, inner) => (op === '^' ? `<sup>${inner}</sup>` : `<sub>${inner}</sub>`);

export function maths(html) {
  return String(html)
    .replace(/\\([_^])/g, (_, op) => (op === '^' ? '\u0001' : '\u0002'))
    .replace(GROUP, (_, op, inner) => tag(op, inner))
    .replace(SIMPLE, (_, op, inner) => tag(op, inner))
    .replace(/\u0001/g, '^')
    .replace(/\u0002/g, '_');
}

/** User text to safe inline HTML: escape, maths, and line breaks. */
export function rich(text) {
  return maths(esc(String(text ?? '').replace(/\r\n?/g, '\n').trim())).replace(/\n/g, '<br>');
}

/** User text on one line, for an echo of the question: cloze marks and line breaks removed. */
export function plain(text) {
  return clozeSegments(text)
    .map((s) => (s.type === 'text' ? s.text : s.answer))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

// Cloze deletions, as in Anki: "Water boils at {{c1::100 °C}}" or "{{c2::Lisbon::capital}}".
// A scanner, not a regex, so braces inside the answer (e^{-x}) do not end it early.
const OPEN = /\{\{c(\d{1,2})::/g;

/**
 * Split text into text and cloze segments. Throws on an unclosed cloze.
 * @returns {{type:'text',text:string}|{type:'cloze',n:number,answer:string,hint:string}}[]
 */
export function clozeSegments(text) {
  const src = String(text ?? '');
  const out = [];
  let last = 0;
  OPEN.lastIndex = 0;
  let m;
  while ((m = OPEN.exec(src))) {
    let i = OPEN.lastIndex;
    let depth = 0;
    let end = -1;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (ch === '{') depth++;
      else if (ch === '}') {
        if (depth > 0) depth--;
        else if (src[i + 1] === '}') {
          end = i;
          break;
        }
      }
    }
    if (end === -1) throw new Error(`unclosed cloze "${src.slice(m.index, m.index + 24)}…": end it with }}`);
    if (m.index > last) out.push({ type: 'text', text: src.slice(last, m.index) });
    const inner = src.slice(OPEN.lastIndex, end);
    const cut = inner.lastIndexOf('::');
    out.push({
      type: 'cloze',
      n: Number(m[1]),
      answer: cut === -1 ? inner : inner.slice(0, cut),
      hint: cut === -1 ? '' : inner.slice(cut + 2),
    });
    last = end + 2;
    OPEN.lastIndex = last;
  }
  if (last < src.length) out.push({ type: 'text', text: src.slice(last) });
  return out;
}

/** The cloze numbers in a text, sorted: "{{c2::a}} {{c1::b}}" -> [1, 2]. Empty for plain text. */
export function clozeNumbers(text) {
  if (!/\{\{c\d/.test(String(text ?? ''))) return [];
  return [...new Set(clozeSegments(text).filter((s) => s.type === 'cloze').map((s) => s.n))].sort((a, b) => a - b);
}

/**
 * Render cloze text for one card. The active number is hidden on the front
 * and highlighted on the back; other numbers show as plain text.
 */
export function clozeHtml(text, active, side) {
  const html = clozeSegments(String(text ?? '').replace(/\r\n?/g, '\n').trim())
    .map((s) => {
      if (s.type === 'text') return esc(s.text);
      if (s.n !== active) return esc(s.answer);
      if (side === 'front') return `<span class="cloze-gap">[${s.hint ? esc(s.hint) : '…'}]</span>`;
      return `<mark class="cloze">${esc(s.answer)}</mark>`;
    })
    .join('');
  return maths(html).replace(/\n/g, '<br>');
}
