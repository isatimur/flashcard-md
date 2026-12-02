// Prove the print layout: render every example in every theme on every paper,
// print each to PDF in Chromium, and require the expected page count with text
// that fits every card face at a readable size. Fold and short-edge layouts
// run too, for each example in its own theme.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderPrint, settings } from '../skills/flashcard-md/scripts/lib/render.mjs';
import { validate } from '../skills/flashcard-md/scripts/lib/validate.mjs';
import { parseDeck, formatOf, titleFromFile, inlineImages } from '../skills/flashcard-md/scripts/lib/parse.mjs';
import { expandCards } from '../skills/flashcard-md/scripts/lib/cards.mjs';
import { planSheet, PAPER_IDS } from '../skills/flashcard-md/scripts/lib/layout.mjs';
import { THEME_IDS } from '../skills/flashcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// The main text on a card face must print at least this large, in points.
const MIN_PT = 8;

const exDir = path.join(root, 'examples');
const examples = readdirSync(exDir).filter((f) => /\.(json|md|csv|tsv)$/.test(f)).sort();
if (!examples.length) throw new Error('no examples to check');

const jobs = [];
for (const file of examples) {
  const { deck } = parseDeck(readFileSync(path.join(exDir, file), 'utf8'), formatOf(file), { title: titleFromFile(file) });
  const { errors } = validate(deck);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const missing = inlineImages(deck, exDir);
  if (missing.length) throw new Error(`${file}: ${missing.join('; ')}`);
  const name = file.replace(/\.[^.]+$/, '');
  for (const theme of THEME_IDS) for (const paper of PAPER_IDS) jobs.push({ name: `${name}-${theme}-${paper}`, deck, opts: { theme, paper } });
  jobs.push({ name: `${name}-short`, deck, opts: { duplex: 'short' } });
  jobs.push({ name: `${name}-fold`, deck, opts: { layout: 'fold' } });
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let lowest = Infinity;
for (const { name, deck, opts } of jobs) {
  const s = settings(deck, opts);
  const plan = planSheet(s);
  const sheets = Math.ceil(expandCards(deck).length / plan.perSheet);
  const expected = s.layout === 'fold' ? sheets : sheets * 2;
  const html = path.join(outDir, `${name}.html`);
  writeFileSync(html, renderPrint(deck, opts));
  await openCard(page, html);
  await page.emulateMedia({ media: 'print' });
  const fit = await page.evaluate(() => {
    document.documentElement.setAttribute('data-fit', 'pending');
    window.flashcardFit();
    // The main text of each face, in points (CSS px x 0.75).
    const sizes = [...document.querySelectorAll('.face-text')].map((t) => parseFloat(getComputedStyle(t).fontSize) * 0.75);
    return { fit: document.documentElement.dataset.fit, pt: Math.round(Math.min(...sizes) * 10) / 10 };
  });
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const ok = pages === expected && fit.fit === 'ok' && fit.pt >= MIN_PT;
  lowest = Math.min(lowest, fit.pt);
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages}/${expected} pages, fit=${fit.fit}, smallest text ${fit.pt} pt`);
}
await browser.close();
console.log(failures
  ? `${failures} of ${jobs.length} layouts failed`
  : `all ${jobs.length} layouts print to the expected page count; every face fits, main text ${lowest} pt or larger; PDFs in ${path.relative(root, outDir) || outDir}`);
process.exit(failures ? 1 : 0);
