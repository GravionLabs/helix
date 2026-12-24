# Quick pick

`hx-quick-pick`: a pick list with a search field, rendered inline. The user types, the list narrows to the matches with the matched characters marked, the arrows move a highlight and Enter picks. The focus stays in the field. Put it into an [`hx-dialog`](dialog.md), an [`hx-popover`](popover.md) or a panel; the component draws no overlay of its own.

```html
<hx-quick-pick [items]="commands" placeholder="Type a command" ariaLabel="Commands" (picked)="run($event)" />

<!-- the app searches itself: show the items as given, with their own highlight ranges -->
<hx-quick-pick [items]="results" [filter]="false" [(query)]="text" [(active)]="current" />
```

```ts
import { HxQuickPick, type HxQuickPickItem } from '@gravionlabs/helix-ui';

commands: HxQuickPickItem<() => void>[] = [
  { id: 'save', label: 'Save file', group: 'File', keys: ['Ctrl', 'S'], value: () => this.save() },
  { id: 'open', label: 'Open folder', group: 'File', hint: 'Recent', value: () => this.open() },
  { id: 'theme', label: 'Toggle theme', group: 'View', icon: 'pi pi-moon', disabled: true },
];

run(item: HxQuickPickItem<() => void>) {
  item.value?.();
}
```

## Items

`items` is a list of `HxQuickPickItem<T>`:

| Field      | Type            | Description                                                                                            |
| ---------- | --------------- | ------------------------------------------------------------------------------------------------------ |
| `id`       | `string`        | Unique within the list; `active` and `picked` refer to it.                                             |
| `label`    | `string`        | The text that is searched, ranked and marked.                                                          |
| `detail`   | `string`        | A second, muted text after the label.                                                                  |
| `group`    | `string`        | The heading of the group; a heading is drawn before each run of consecutive items with the same group. |
| `icon`     | `string`        | CSS classes of an icon in front of the label, e.g. `pi pi-save`.                                       |
| `keys`     | `string[]`      | Key caps at the end of the row, shown with [`hx-kbd`](kbd.md).                                         |
| `hint`     | `string`        | A short text at the end of the row.                                                                    |
| `disabled` | `boolean`       | The row is shown but cannot be highlighted or picked.                                                  |
| `value`    | `T`             | Any payload the app needs when the item is picked.                                                     |
| `ranges`   | `HxTextRange[]` | Ranges of `label` to mark, used only with `[filter]="false"` when the app ranks the items itself.      |

## Inputs, models and output

| Name           | Kind            | Default        | Description                                                                                                             |
| -------------- | --------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `items`        | input           | `[]`           | The rows, see above.                                                                                                    |
| `filter`       | input           | `true`         | Rank `items` by `label` with `hxFuzzyRank` while the user types; `false` shows them as given.                           |
| `placeholder`  | input           | `''`           | Placeholder of the search field.                                                                                        |
| `ariaLabel`    | input           |                | Accessible name of the field and the list.                                                                              |
| `emptyMessage` | input           | `'No results'` | Shown when no row matches.                                                                                              |
| `resultsLabel` | input           | `n results`    | A function of the number of results above 0, for the text of the live region; the default says `1 result`, `2 results`. |
| `scrollHeight` | input           |                | A CSS length: the maximum height of the list; it scrolls beyond.                                                        |
| `query`        | model (two-way) | `''`           | The text of the search field.                                                                                           |
| `active`       | model (two-way) | first enabled  | The `id` of the highlighted row. A new query, or items that no longer hold it, highlight the first row.                 |
| `picked`       | output          |                | Emits the `HxQuickPickItem` chosen with Enter or a click.                                                               |

Methods: `focus()` puts the focus into the search field; `move(delta)` moves the highlight by `delta` enabled rows, wrapping around the ends.

Escape is not handled here: the host (a dialog, for example) closes on it.

- **Behaviour:** with a query the list is one ranked list and the groups are not drawn; without a query the rows keep their order and show their groups. A status line under the list says the number of results (`resultsLabel`), or the empty message.
- **Keyboard:** ArrowDown and ArrowUp move the highlight and wrap around; PageDown and PageUp move eight rows without wrapping; Ctrl+Home and Ctrl+End go to the first and the last enabled row (Home and End alone keep their caret behaviour in the field); Enter picks the highlighted row. Typing goes to the field.
- **Click:** a click picks the row and returns the focus to the field.
- **Accessibility:** the field is a `combobox` with `aria-autocomplete="list"`, `aria-controls` and `aria-activedescendant` pointing at the highlighted row. The list is a `listbox`, its rows are `option`s with `aria-selected` and `aria-disabled`; each group is a `group` named by its heading. A polite live region (`role="status"`) announces the number of results or the empty message. Give the component an `ariaLabel`.

## Fuzzy matching

The filter is a pair of pure functions, exported from `@gravionlabs/helix-ui` and usable without the component.

```ts
import { hxFuzzyMatch, hxFuzzyRank } from '@gravionlabs/helix-ui';

hxFuzzyMatch(query: string, text: string): HxFuzzyMatch | null;

hxFuzzyRank<T>(items: readonly T[], query: string, text: (item: T) => string):
  { item: T; score: number; ranges: readonly HxTextRange[] }[];
```

`HxFuzzyMatch` is `{ score: number; kind: 'words' | 'scattered'; ranges: HxTextRange[] }`, and `HxTextRange` is `{ start: number; end: number }` with `end` exclusive.

**Matching rules**

- Case is ignored. An empty query matches everything with score `0`, kind `words` and no ranges. A query that does not match returns `null`.
- The characters of the query must occur in the text in order, whitespace in the query ignored (`opf` and `op f` find _Open file_), **or** each word of the query must occur on its own, the words in any order (`tab close` finds _Close tab_). No character counts for two words; the longest word takes its place first.
- A **word start** is the first character of the text, or a character after anything that is not a letter or a digit (a space, `-`, `_`, `.`, `/`, `(`, …).
- The **kind** is `words` when every run of matched characters starts a word: a prefix, a later word, initials (`of` in _Open file_). It is `scattered` when at least one run starts inside a word (`git` in _Toggle formatting toolbox_).
- A `words` match always scores above a `scattered` one. Within a kind, a match in the order of the query scores above one with the words in another order.
- Within that, of the ways the query fits the text the best one counts: a matched character scores 1, index 0 adds 10, a word start adds 8, a character directly after the previous match adds 5, a gap before it subtracts 0.5 per skipped character (at most 5 points).
- A text equal to the query adds 50; a text that starts with the query adds 20. Each character of the text subtracts 0.01, so of two equal matches the shorter text ranks first.
- Consecutive matched characters are merged into one range in `ranges`, ascending, also when the words were found in another order.

**Ranking**

`hxFuzzyRank` keeps the matching items, best score first; equal scores keep the input order. A `scattered` match is listed only when no item has a `words` match: `git` lists _Git changes_ and not _Toggle formatting toolbox_, and lists the latter when nothing better exists. An empty query returns all items in the input order with score `0`.

**Example**

```ts
hxFuzzyMatch('tab close', 'Close tab');
// kind 'words', ranges [{ start: 0, end: 5 }, { start: 6, end: 9 }]

hxFuzzyMatch('opn', 'Open'); // kind 'scattered': "n" starts a run inside the word
hxFuzzyMatch('xyz', 'Open'); // null
```

## Tokens

The look comes from the design tokens `--h-listbox-*` and `--h-inputtext-*` (see [Theming](../HELIX-UI.md#theming)); the key caps are [`hx-kbd`](kbd.md). Override the tokens in your theme, never the component CSS.

Part of [`@gravionlabs/helix-ui`](../HELIX-UI.md); all components are listed in the [component reference](README.md).
