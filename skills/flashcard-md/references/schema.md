# Deck JSON

A deck is one JSON object with a title and a list of cards. The JSON Schema is in [../schema.json](../schema.json).

## Deck fields

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `title` | yes | text, 120 characters | The deck name. |
| `cards` | yes | list, 1 to 2000 | The cards. See below. |
| `subtitle` | no | text, 160 characters | One line under the title. |
| `theme` | no | `index`, `tagged`, `kanso`, `chalk`, `picture` | Default `index`. See [themes.md](themes.md). |
| `size` | no | `3x5`, `a7`, `business` | Default `3x5`. |
| `paper` | no | `a4`, `letter` | Default `a4`. |
| `duplex` | no | `long`, `short` | The edge the printer flips on. Default `long`. |
| `layout` | no | `duplex`, `fold` | Default `duplex`. `fold` prints one side to fold in half. |
| `per` | no | `8`, `10` | Cards per sheet, only with `"size": "business"`. Default 10. |
| `lang` | no | language tag | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `$schema` | no | URL | Lets editors check the file. |

Command-line flags override the deck's own settings.

## Card fields

| Field | Required | Limit | What it holds |
| --- | --- | --- | --- |
| `front` | yes, or `image` | 400 characters | The prompt. |
| `back` | yes, unless cloze | 600 characters | The answer. On a cloze card, an extra note. |
| `hint` | no | 120 characters | A small hint on the front. |
| `note` | no | 400 characters | A small note under the answer. |
| `tags` | no | 8 tags of 32 characters | Groups. The first tag picks the card colour. |
| `image` | no | | An `https://` URL, a `data:image/…` URI, or a relative path to a `.png`, `.jpg`, `.gif`, `.webp` or `.svg` file. Local files are embedded. |
| `alt` | with `image` | 200 characters | A few words that say what the picture shows. |

Any other field is an error.

## Text rules

- A line break stays a line break.
- `H_2O`, `x^2`, `SO_4^2-`, `e^{-x}`: `_` makes a subscript and `^` a superscript. Use `\_` and `\^` for the characters themselves. Nothing else is maths.
- `{{c1::word}}` in `front` makes a cloze card: the front shows a blank, the back shows the word highlighted. `{{c1::word::hint}}` shows the hint in the blank. Each number (`c1`, `c2`, …) makes its own card.
- All text is escaped. HTML in a card shows as text; it never runs.

## Example

```json
{
  "title": "Chemistry basics",
  "theme": "chalk",
  "size": "3x5",
  "cards": [
    { "front": "H_2O", "back": "Water", "note": "Two hydrogen atoms, one oxygen atom.", "tags": ["formulas"] },
    { "front": "The {{c1::nucleus}} holds the cell's {{c2::DNA}}.", "tags": ["cells"] },
    { "front": "Cow", "back": "A cow says moo.", "image": "img/cow.svg", "alt": "A smiling cow" }
  ]
}
```
