# Notes format

The engine reads plain notes directly. Use `.md` or `.txt` for lists and `.csv` or `.tsv` for tables. `convert` turns any of them into a JSON deck.

## Markdown or text

```text
# Portuguese at the market        the first heading names the deck
theme: index                      deck settings, before the first card
size: 3x5

## Food                           a section heading tags the cards below it

Q: a maçã                         a question...
A: the apple                      ...and its answer; more lines continue it
Hint: feminine                    optional: Hint:, Note:, Tags:, Image:, Alt:

o pão | the bread                 a row: front | back | tags | hint
- o queijo | the cheese           list bullets are fine

The {{c1::nucleus}} holds DNA.    a line with a cloze is a card on its own
```

- Settings: `title`, `subtitle`, `lang`, `theme`, `size`, `paper`, `duplex`, `layout`, `per`.
- `Tags:` takes a list such as `verbs, daily`.
- A line that is none of these gives a warning and is skipped.
- Code fences, `---` rules and HTML comments are skipped.

## CSV and TSV

Columns in order: front, back, tags, hint, note, image, alt. A header row is optional; `question`, `answer`, `term` and `definition` work as names too. Quote a cell that holds a comma. Lines such as `# theme: tagged` at the top set deck settings.

```csv
# title: World capitals
# size: business
front,back,tags,hint
Portugal,Lisbon,Europe,
Morocco,Rabat,Africa,not Casablanca
```

Without a `title`, the deck takes its name from the file name.
