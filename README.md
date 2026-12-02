# flashcard-md

[![CI](https://github.com/isatimur/flashcard-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/flashcard-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/flashcard-md)](https://github.com/isatimur/flashcard-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-164536)](https://isatimur.github.io/flashcard-md/)

Turn your notes into double-sided study cards you print, cut and learn from.

![A sheet of ten business-size cards in the tagged theme, colour-coded by region, with cut marks](site/shots/sheet-front.jpg)

flashcard-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/flashcard-md/

## What it does

- Reads a JSON deck, or plain notes: `Q:`/`A:` lines, `front | back` rows, CSV or TSV.
- Prints sheets of cards with cut marks: 3 × 5 in, A7, or business cards at 8 or 10 per sheet, on A4 or US Letter.
- Mirrors the backs so each one lands behind its front, for printers that flip on the long edge or the short edge. Or prints one side to fold in half.
- Makes cloze cards from `{{c1::word}}`, and handles hints, notes, tags, pictures and simple `H_2O` and `x^2`.
- Writes a one-file study page (Space flips, arrows move, K marks known, progress saved) and an Anki import file.
- Ships five themes. Escapes all user text. Arabic runs right to left; Japanese, Cyrillic and accents get the right fonts.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/flashcard-md
/plugin install flashcard-md@flashcard-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/flashcard-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/flashcard-md render notes.md --out cards.html
```

## Ask your agent

> Make flashcards from my Portuguese notes. 3 by 5 cards, my printer flips on the long edge.

The skill will:

1. Read your notes and ask for anything it needs.
2. Validate the deck and fix every problem it finds.
3. Show your first card in three themes, so you can pick one.
4. Render the print sheets and tell you how to print and cut them.
5. On request, make a study page and an Anki file.

The skill never invents answers.

## Themes

| | |
| --- | --- |
| ![Index theme: 'a maçã' typed under a red rule](site/shots/index-front.jpg) **index**: typed question, handwritten answer | ![Chalk theme: H2SO4 in chalk on slate](site/shots/chalk-front.jpg) **chalk**: chalk on slate |
| ![Tagged theme: 'Hungary' in heavy type on vermilion](site/shots/tagged-front.jpg) **tagged**: one colour per tag | ![Kanso theme: 包丁 in mincho type with a red seal](site/shots/kanso-front.jpg) **kanso**: minimal Japanese study |
| ![Picture theme: a smiling cow in an orange frame](site/shots/picture-front.jpg) **picture**: kids' picture cards | |

More in [skills/flashcard-md/references/themes.md](skills/flashcard-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/flashcard-md.mjs <command>`.

```text
flashcard-md validate <deck>
flashcard-md render   <deck> [--theme <id>] [--size 3x5|a7|business] [--paper a4|letter]
                             [--duplex long|short] [--layout duplex|fold] [--per 8|10] [--out deck.html]
flashcard-md study    <deck> [--theme <id>] [--out deck-study.html]
flashcard-md anki     <deck> [--out deck.tsv]
flashcard-md preview  <deck> [--themes a,b,c] [--out deck-previews.html]
flashcard-md convert  <notes.md|.txt|.csv|.tsv> [--out deck.json]
flashcard-md pdf      <deck.html> [--out deck.pdf]    # only when Playwright is installed
flashcard-md themes
```

A deck is a `.json`, `.md`, `.txt`, `.csv` or `.tsv` file. The formats are in [skills/flashcard-md/references/schema.md](skills/flashcard-md/references/schema.md), [skills/flashcard-md/references/notes.md](skills/flashcard-md/references/notes.md) and [schema/flashcard-md.schema.json](schema/flashcard-md.schema.json). The eight decks in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, duplex, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper, plus fold and short edge (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
