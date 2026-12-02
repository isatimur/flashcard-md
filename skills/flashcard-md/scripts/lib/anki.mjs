// Export a deck as an Anki import file: tab-separated, HTML fields.
// Anki 2.1.55 or newer reads the header lines and picks the note type per row:
//   Basic  front, back, tags        Cloze  text with {{c1::…}}, back extra, tags
// In Anki: File > Import, pick the .txt or .tsv file, check the note types.

import { esc, maths } from './text.mjs';

/** One field: escaped HTML on one line, so tabs and newlines cannot break the row. */
function field(text) {
  return maths(esc(String(text ?? '').replace(/\r\n?/g, '\n').trim()))
    .replace(/\t/g, ' ')
    .replace(/\n/g, '<br>');
}

const tagWord = (t) => String(t).trim().replace(/\s+/g, '_').replace(/[\t"]/g, '');

/** Anki TSV for a deck. Image paths stay as written: copy local files into Anki's media folder. */
export function toAnki(deck) {
  const lines = [
    '#separator:tab',
    '#html:true',
    '#notetype column:1',
    `#deck:${String(deck.title ?? 'Flashcards').replace(/[\r\n\t]+/g, ' ').trim()}`,
    '#tags column:4',
  ];
  for (const card of deck.cards || []) {
    const front = String(card.front ?? '');
    const isCloze = /\{\{c\d+::/.test(front);
    const img = typeof card.image === 'string' && card.image ? `<img src="${esc(card.image)}" alt="${esc(card.alt ?? '')}">` : '';
    // Cloze marks {{c1::…}} hold no HTML characters, so they pass through as typed.
    let first = field(front);
    if (img) first = first ? `${img}<br>${first}` : img;
    if (card.hint) first += `<br><small>${field(card.hint)}</small>`;
    let second = field(card.back);
    if (card.note) second += `${second ? '<br>' : ''}<small>${field(card.note)}</small>`;
    const tags = (card.tags || []).map(tagWord).filter(Boolean).join(' ');
    lines.push([isCloze ? 'Cloze' : 'Basic', first, second, tags].join('\t'));
  }
  return lines.join('\n') + '\n';
}
