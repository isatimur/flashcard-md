// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html         print sheets for every example, in its own theme
//   site/examples/<example>-study.html   the study page for every example
//   site/examples/<example>.tsv          the Anki export for every example
//   site/shots/<theme>-front.jpg, -back.jpg   one card per theme, both sides
//   site/shots/sheet-front.jpg, sheet-back.jpg, fold.jpg, study.jpg
//   site/sitemap.xml                     the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPrint, renderPreview } from '../skills/flashcard-md/scripts/lib/render.mjs';
import { renderStudy } from '../skills/flashcard-md/scripts/lib/study.mjs';
import { toAnki } from '../skills/flashcard-md/scripts/lib/anki.mjs';
import { validate } from '../skills/flashcard-md/scripts/lib/validate.mjs';
import { parseDeck, formatOf, titleFromFile, inlineImages } from '../skills/flashcard-md/scripts/lib/parse.mjs';

const SITE_URL = 'https://isatimur.github.io/flashcard-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

// The card each theme shows on the site: example file and card index.
const THEME_SHOTS = {
  index: ['portuguese-market.md', 0],
  tagged: ['world-capitals.csv', 3],
  kanso: ['japanese-kitchen.json', 0],
  chalk: ['chemistry-basics.json', 3],
  picture: ['kids-animals.json', 0],
};

const files = readdirSync(path.join(root, 'examples')).filter((f) => /\.(json|md|csv|tsv)$/.test(f)).sort();
const decks = {};
const pages = [];
for (const file of files) {
  const name = file.replace(/\.[^.]+$/, '');
  const { deck } = parseDeck(readFileSync(path.join(root, 'examples', file), 'utf8'), formatOf(file), { title: titleFromFile(file) });
  const { errors } = validate(deck);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  writeFileSync(path.join(exDir, `${name}.tsv`), toAnki(deck));
  const missing = inlineImages(deck, path.join(root, 'examples'));
  if (missing.length) throw new Error(`${file}: ${missing.join('; ')}`);
  decks[file] = deck;
  writeFileSync(path.join(exDir, `${name}.html`), renderPrint(deck));
  writeFileSync(path.join(exDir, `${name}-study.html`), renderStudy(deck));
  pages.push(`${name}.html`, `${name}-study.html`);
}
const cap = decks['chemistry-basics.json'];
writeFileSync(path.join(exDir, 'chemistry-basics-fold.html'), renderPrint(cap, { layout: 'fold' }));
pages.push('chemistry-basics-fold.html');
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${p}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  const tmp = path.join(root, '.cache', 'site');
  mkdirSync(tmp, { recursive: true });
  const fits = async (file) => {
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit the card`);
  };
  const shoot = async (selector, name, index = 0) => {
    const el = (await page.$$(selector))[index];
    await el.screenshot({ path: path.join(shotDir, name), type: 'jpeg', quality: 88 });
    console.log(`shot site/shots/${name}`);
  };

  // One card per theme, front and back, without the screen-only outline.
  for (const [theme, [file, i]] of Object.entries(THEME_SHOTS)) {
    const d = decks[file];
    const one = { ...d, cards: [d.cards[i]] };
    const html = path.join(tmp, `${theme}.html`);
    writeFileSync(html, renderPreview(one, { themes: [theme] }).replace('</style>', '.preview .face{box-shadow:none}</style>'));
    await fits(html);
    await shoot('.face-front', `${theme}-front.jpg`);
    await shoot('.face-back', `${theme}-back.jpg`);
  }

  // A full sheet of fronts and its sheet of backs, a fold sheet, and the study page.
  const hide = '<style>.bar{display:none}.sheets{padding:0;gap:0}.sheet{box-shadow:none}</style></head>';
  const sheet = path.join(tmp, 'sheet.html');
  writeFileSync(sheet, renderPrint(decks['world-capitals.csv']).replace('</head>', hide));
  await fits(sheet);
  await shoot('.sheet', 'sheet-front.jpg', 0);
  await shoot('.sheet', 'sheet-back.jpg', 1);
  const fold = path.join(tmp, 'fold.html');
  writeFileSync(fold, renderPrint(decks['chemistry-basics.json'], { layout: 'fold' }).replace('</head>', hide));
  await fits(fold);
  await shoot('.sheet', 'fold.jpg', 0);
  await page.setViewportSize({ width: 1100, height: 760 });
  await fits(path.join(exDir, 'japanese-kitchen-study.html'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(shotDir, 'study.jpg'), type: 'jpeg', quality: 86 });
  console.log('shot site/shots/study.jpg');
  await browser.close();
}
