// Card sizes, papers and the sheet plan. All lengths in millimetres.
//
// Duplex rule: the printer turns the sheet over one edge. Turning over a
// vertical edge mirrors x; turning over a horizontal edge mirrors y. The
// long edge of a portrait sheet is vertical; of a landscape sheet, horizontal.
// The grid is centred on the sheet, so a mirrored cell is always another
// cell, and the back of card i lands exactly behind card i.

export const SIZES = {
  '3x5': { w: 127, h: 76.2, k: 1.32, label: '3 × 5 in index card' },
  a7: { w: 74, h: 105, k: 1.18, label: 'A7, 74 × 105 mm' },
  business: { w: 88.9, h: 50.8, k: 1, label: 'Business card, 3.5 × 2 in' },
};
export const SIZE_IDS = Object.keys(SIZES);
export const DEFAULT_SIZE = '3x5';

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';

export const DUPLEX = ['long', 'short'];
export const LAYOUTS = ['duplex', 'fold'];
export const PER = [8, 10];

/** Unprintable border most printers keep. Cards stay inside it. */
export const MARGIN = 6;

const r2 = (n) => Math.round(n * 100) / 100;

function fitCount(space, cell, gap) {
  return Math.max(0, Math.floor((space + gap + 1e-6) / (cell + gap)));
}

function orientations(paper) {
  return [
    { orientation: 'portrait', sw: paper.w, sh: paper.h },
    { orientation: 'landscape', sw: paper.h, sh: paper.w },
  ];
}

/**
 * Plan one sheet: its size, orientation and the cells cards go in.
 * duplex: cells hold fronts; backs go on the next page, mirrored.
 * fold:   cells hold fronts left of a vertical fold line; backs sit right of it.
 */
export function planSheet({ size = DEFAULT_SIZE, paper = DEFAULT_PAPER, layout = 'duplex', per } = {}) {
  const card = SIZES[size];
  const sheet = PAPERS[paper];
  if (!card) throw new Error(`unknown size "${size}"; use one of: ${SIZE_IDS.join(', ')}`);
  if (!sheet) throw new Error(`unknown paper "${paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (!LAYOUTS.includes(layout)) throw new Error(`unknown layout "${layout}"; use one of: ${LAYOUTS.join(', ')}`);
  const { w: cw, h: ch } = card;

  let best = null;
  for (const o of orientations(sheet)) {
    let cols;
    let rows;
    let gap = 0;
    if (layout === 'fold') {
      cols = fitCount(o.sw / 2 - MARGIN, cw, 0);
      rows = fitCount(o.sh - 2 * MARGIN, ch, 0);
    } else if (size === 'business') {
      // Ten per sheet: two columns of five, edge to edge, like card stock.
      // Eight per sheet: two columns of four with a gap, for easier cutting.
      const want = Number(per) === 8 ? 8 : 10;
      gap = want === 8 ? 8 : 0;
      cols = Math.min(2, fitCount(o.sw - 2 * MARGIN, cw, gap));
      rows = Math.min(want / 2, fitCount(o.sh - 2 * MARGIN, ch, gap));
      if (cols * rows < want) cols = rows = 0;
    } else {
      cols = fitCount(o.sw - 2 * MARGIN, cw, 0);
      rows = fitCount(o.sh - 2 * MARGIN, ch, 0);
    }
    const count = cols * rows;
    if (count > 0 && (!best || count > best.cols * best.rows)) best = { ...o, cols, rows, gap };
  }
  if (!best) throw new Error(`a ${card.label} card does not fit on ${sheet.label} with this layout`);

  const { sw, sh, cols, rows, gap, orientation } = best;
  const gridW = cols * cw + (cols - 1) * gap;
  const gridH = rows * ch + (rows - 1) * gap;
  const x0 = layout === 'fold' ? sw / 2 - gridW : (sw - gridW) / 2;
  const y0 = (sh - gridH) / 2;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // In fold mode, column 0 touches the fold, so the fold is a closed edge.
      const x = layout === 'fold' ? sw / 2 - (c + 1) * cw : x0 + c * (cw + gap);
      cells.push({ x: r2(x), y: r2(y0 + r * (ch + gap)), row: r, col: c });
    }
  }
  return {
    size, paper, layout, sw, sh, cw, ch, k: card.k, cols, rows, gap, orientation,
    perSheet: cells.length, cells,
    grid: { x: r2(x0), y: r2(y0), w: r2(layout === 'fold' ? gridW * 2 : gridW), h: r2(gridH) },
    foldX: layout === 'fold' ? r2(sw / 2) : null,
  };
}

/** Which axis the sheet turns over: 'x' mirrors left-right, 'y' mirrors top-bottom. */
export function flipAxis(orientation, duplex = 'long') {
  const longIsVertical = orientation === 'portrait';
  const vertical = duplex === 'long' ? longIsVertical : !longIsVertical;
  return vertical ? 'x' : 'y';
}

/** Mirror a card rectangle across the sheet: the place its back must print. */
export function mirror(cell, plan, axis) {
  return axis === 'x'
    ? { x: r2(plan.sw - cell.x - plan.cw), y: cell.y }
    : { x: cell.x, y: r2(plan.sh - cell.y - plan.ch) };
}

/** Where the back of a card goes: on the back page (duplex) or across the fold. */
export function backCell(cell, plan, duplex = 'long') {
  if (plan.layout === 'fold') return mirror(cell, plan, 'x');
  return mirror(cell, plan, flipAxis(plan.orientation, duplex));
}

/** Cut marks: short lines outside the grid at every card edge. */
export function cutMarks(plan, cells) {
  const xs = new Set();
  const ys = new Set();
  for (const c of cells) {
    xs.add(r2(c.x)).add(r2(c.x + plan.cw));
    ys.add(r2(c.y)).add(r2(c.y + plan.ch));
  }
  const left = Math.min(...cells.map((c) => c.x));
  const right = Math.max(...cells.map((c) => c.x + plan.cw));
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const GAP = 1.5;
  const LEN = Math.min(4, Math.max(1.5, Math.min(left, plan.sw - right, top, plan.sh - bottom) - GAP - 1));
  const marks = [];
  for (const x of xs) {
    marks.push({ x, y: r2(top - GAP - LEN), w: 0, h: LEN }, { x, y: r2(bottom + GAP), w: 0, h: LEN });
  }
  for (const y of ys) {
    marks.push({ x: r2(left - GAP - LEN), y, w: LEN, h: 0 }, { x: r2(right + GAP), y, w: LEN, h: 0 });
  }
  return marks;
}
