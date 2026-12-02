// Turn deck cards into printable cards: cloze notes split into one card per
// number, text becomes safe HTML, and each tag gets a colour.

import { rich, plain, esc, maths, textDir, clozeNumbers, clozeHtml } from './text.mjs';

// Colour per tag, in order of first use. Each pairs with a readable ink.
export const TAG_COLOURS = [
  ['#e2471f', '#ffffff'], // vermilion
  ['#1f4fd1', '#ffffff'], // cobalt
  ['#0d8a5f', '#ffffff'], // jade
  ['#f2b705', '#1b1b1b'], // saffron
  ['#c2185b', '#ffffff'], // raspberry
  ['#00838f', '#ffffff'], // teal
  ['#6a3fb5', '#ffffff'], // violet
  ['#ef7d1a', '#1b1b1b'], // marigold
  ['#2e7d32', '#ffffff'], // fern
  ['#3d4a5c', '#ffffff'], // slate
];
export const UNTAGGED = ['#1d2330', '#ffffff'];

/** Map each tag to a colour, by first use across the deck. */
export function tagColours(deck) {
  const map = new Map();
  for (const card of deck.cards || []) {
    for (const t of card.tags || []) {
      if (!map.has(t)) map.set(t, TAG_COLOURS[map.size % TAG_COLOURS.length]);
    }
  }
  return map;
}

const SAFE_IMAGE = /^(https?:\/\/|data:image\/(png|jpeg|jpg|gif|webp|svg\+xml)[;,])/i;

/** An image src the page can use, escaped; '' for anything else. */
export function imageSrc(src) {
  return typeof src === 'string' && SAFE_IMAGE.test(src) ? esc(src) : '';
}

/**
 * Expand a deck into printable cards, numbered from 1.
 * Every text field is HTML already escaped; ref is plain text (escape on use).
 */
export function expandCards(deck) {
  const colours = tagColours(deck);
  const out = [];
  for (const card of deck.cards || []) {
    const front = String(card.front ?? '');
    const tags = (card.tags || []).map(String);
    const [colour, ink] = tags.length ? colours.get(tags[0]) : UNTAGGED;
    const base = {
      tags,
      colour,
      ink,
      hint: card.hint ? rich(card.hint) : '',
      note: card.note ? rich(card.note) : '',
      image: imageSrc(card.image),
      alt: String(card.alt ?? ''),
    };
    const numbers = clozeNumbers(front);
    if (numbers.length) {
      for (const k of numbers) {
        out.push({
          ...base,
          n: out.length + 1,
          cloze: k,
          front: clozeHtml(front, k, 'front'),
          back: clozeHtml(front, k, 'back'),
          // The text under "back" is an extra note on a cloze card.
          note: [card.back ? rich(card.back) : '', base.note].filter(Boolean).join('<br>'),
          frontDir: textDir(plain(front)),
          backDir: textDir(plain(front)),
          ref: '',
        });
      }
    } else {
      out.push({
        ...base,
        n: out.length + 1,
        cloze: 0,
        front: rich(front),
        back: rich(card.back),
        frontDir: textDir(front),
        backDir: textDir(card.back),
        ref: front ? maths(esc(plain(front))) : '',
        refDir: textDir(front),
      });
    }
  }
  return out;
}
