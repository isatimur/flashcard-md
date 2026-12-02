# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `flashcard-md` for Claude Code, Cursor, Codex and other agents. The skill reads the notes, validates the deck, shows three theme previews and renders the print sheets.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `study`, `anki`, `preview`, `convert`, `pdf` and `themes`.
- Input as a JSON deck, or as notes: `Q:`/`A:` lines and `front | back` rows in Markdown or text, CSV and TSV.
- Print sheets with cut marks for 3 × 5 in, A7 and business cards (8 or 10 per sheet), on A4 and US Letter. Backs are mirrored for long-edge or short-edge duplex, so the back of each card lands behind its front. A fold-in-half layout for one-sided printers.
- Cloze cards (`{{c1::word}}`), hints, notes, tags, pictures (URL, data URI or a local file, embedded) and simple `^` and `_` super- and subscripts.
- A one-file study page: Space flips, arrows move, K marks known, S shuffles; progress stays in localStorage.
- Anki export as tab-separated Basic and Cloze notes with tags.
- Five themes: `index`, `tagged`, `kanso`, `chalk` and `picture`.
- Right-to-left faces for Arabic and Hebrew, fonts for Arabic and Japanese. All user text is escaped.
- Eight fictional example decks, including an Arabic–English deck and a cloze deck.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/flashcard-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/flashcard-md/releases/tag/v0.1.0
