// Validate a deck. Zero dependencies: this mirrors schema/flashcard-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { SIZE_IDS, PAPER_IDS, DUPLEX, LAYOUTS, PER } from './layout.mjs';
import { charCount, clozeNumbers } from './text.mjs';

export const DECK_LIMITS = { title: 120, subtitle: 160 };
export const CARD_LIMITS = { front: 400, back: 600, hint: 120, note: 400, alt: 200 };
export const MAX_CARDS = 2000;
export const MAX_TAGS = 8;
export const MAX_TAG = 32;
export const MAX_IMAGE = 3_000_000;
export const REQUIRED = ['title', 'cards'];
export const DECK_FIELDS = ['$schema', 'title', 'subtitle', 'lang', 'theme', 'size', 'paper', 'duplex', 'layout', 'per', 'cards'];
export const CARD_FIELDS = ['front', 'back', 'hint', 'note', 'tags', 'image', 'alt'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const LONG = { front: 160, back: 240 };

/** An image the page may load: http(s), a data: image, or a relative file path. */
export const IMAGE_URL = /^(https?:\/\/[^\s"'<>]+|data:image\/(png|jpeg|jpg|gif|webp|svg\+xml)(;[a-z0-9=;-]+)?,[^\s"'<>]+)$/i;
export const IMAGE_PATH = /^(?![a-z][a-z0-9+.-]*:)(?!\/)[^\s"'<>?#]+\.(png|jpe?g|gif|webp|svg)$/i;
export const isImageRef = (s) => typeof s === 'string' && (IMAGE_URL.test(s) || IMAGE_PATH.test(s));

/** Check a deck. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object with "title" and "cards"'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!DECK_FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${DECK_FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.title !== 'string' || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'subtitle', 'lang', 'theme', 'size', 'paper', 'duplex', 'layout']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(DECK_LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  const oneOf = (key, list) => {
    if (typeof doc[key] === 'string' && !list.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${list.join(', ')}`);
  };
  oneOf('theme', THEME_IDS);
  oneOf('size', SIZE_IDS);
  oneOf('paper', PAPER_IDS);
  oneOf('duplex', DUPLEX);
  oneOf('layout', LAYOUTS);
  if (doc.per !== undefined) {
    if (!PER.includes(doc.per)) errors.push(`"per" is ${JSON.stringify(doc.per)}; use 8 or 10`);
    else if ((doc.size || 'x') !== 'business') errors.push('"per" works only with "size": "business"; remove it or set the size');
  }
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) {
    errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  }

  if (!Array.isArray(doc.cards)) {
    errors.push('"cards" is required: a list of cards such as [{ "front": "Olá", "back": "Hello" }]');
    return { errors, warnings };
  }
  if (doc.cards.length === 0) errors.push('"cards" is empty; add at least one card');
  if (doc.cards.length > MAX_CARDS) errors.push(`"cards" has ${doc.cards.length} cards; the limit is ${MAX_CARDS}. Split the deck.`);
  let long = 0;
  doc.cards.forEach((card, i) => {
    const at = `card ${i + 1}`;
    if (!card || typeof card !== 'object' || Array.isArray(card)) {
      errors.push(`${at}: must be an object with "front" and "back"`);
      return;
    }
    for (const key of Object.keys(card)) {
      if (!CARD_FIELDS.includes(key)) errors.push(`${at}: unknown field "${key}" (allowed: ${CARD_FIELDS.join(', ')})`);
    }
    for (const key of ['front', 'back', 'hint', 'note', 'image', 'alt']) {
      if (card[key] !== undefined && typeof card[key] !== 'string') errors.push(`${at}: "${key}" must be text`);
    }
    for (const [key, max] of Object.entries(CARD_LIMITS)) {
      if (typeof card[key] === 'string' && charCount(card[key]) > max) errors.push(`${at}: "${key}" has ${charCount(card[key])} characters; the limit is ${max}`);
    }
    const front = typeof card.front === 'string' ? card.front.trim() : '';
    const back = typeof card.back === 'string' ? card.back.trim() : '';
    let cloze = [];
    try {
      cloze = clozeNumbers(front);
    } catch (e) {
      errors.push(`${at}: ${e.message}`);
    }
    if (!front && !card.image) errors.push(`${at}: "front" is required (or an "image")`);
    if (!back && !cloze.length) errors.push(`${at}: "back" is required, unless "front" has a cloze such as {{c1::word}}`);
    if (cloze.length > 20) errors.push(`${at}: ${cloze.length} cloze numbers; the limit is 20`);
    if (typeof card.back === 'string' && /\{\{c\d+::/.test(card.back)) errors.push(`${at}: put cloze deletions in "front", not "back"`);
    if (card.tags !== undefined) {
      if (!Array.isArray(card.tags) || card.tags.some((t) => typeof t !== 'string' || !t.trim())) {
        errors.push(`${at}: "tags" must be a list of words, such as ["verbs", "food"]`);
      } else {
        if (card.tags.length > MAX_TAGS) errors.push(`${at}: ${card.tags.length} tags; the limit is ${MAX_TAGS}`);
        for (const t of card.tags) if (charCount(t) > MAX_TAG) errors.push(`${at}: tag "${t.slice(0, 20)}…" is longer than ${MAX_TAG} characters`);
      }
    }
    if (typeof card.image === 'string') {
      if (card.image.length > MAX_IMAGE) errors.push(`${at}: "image" is over ${MAX_IMAGE / 1e6} MB; use a smaller picture or a URL`);
      else if (!isImageRef(card.image)) {
        errors.push(`${at}: "image" must be an https:// URL, a data:image/… URI, or a relative path to a .png, .jpg, .gif, .webp or .svg file`);
      }
      if (!card.alt) warnings.push(`${at}: the image has no "alt" text; add a few words that say what it shows`);
    }
    if ((typeof card.front === 'string' && charCount(card.front) > LONG.front) || (typeof card.back === 'string' && charCount(card.back) > LONG.back)) long++;
  });
  if (long) warnings.push(`${long} card${long === 1 ? ' has' : 's have'} long text, which shrinks to fit. Keep one idea per card, or use "size": "3x5".`);
  if (doc.size === 'business' && doc.cards.some((c) => c && c.image)) warnings.push('pictures are small on business-card size; "a7" or "3x5" shows them better');
  return { errors, warnings };
}
