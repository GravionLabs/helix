# Diff view

`hx-diff-view` (class `HxDiffView`) from `@gravionlabs/helix-code` shows two versions of a text, side by side or unified, read-only. It highlights the syntax, marks the changed words inside a changed line, shows a change gutter and collapses long unchanged regions. It needs the optional peers `@codemirror/state`, `@codemirror/view`, `@codemirror/merge`, `@codemirror/language` and `@lezer/highlight`, plus `@codemirror/language-data` for the default language list.

```ts
import { HxDiffView } from '@gravionlabs/helix-code';
```

```html
<hx-diff-view aria-label="Changes in app.ts" path="src/app/app.ts" [original]="before" [modified]="after" layout="unified" />
```

## Inputs

| Name                            | Type                                               | Description                                                                                                                                              |
| ------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `original` (required)           | `string`                                           | The old version. Empty: a new file.                                                                                                                      |
| `modified` (required)           | `string`                                           | The new version. Empty: a deleted file.                                                                                                                  |
| `path`                          | `string`                                           | A file name or path; it selects the language. Empty or unknown: plain text.                                                                              |
| `layout`                        | `'split' \| 'unified' \| 'auto'`                   | `split` (default): two columns. `unified`: one column, removed lines inline. `auto`: split when the host is at least `splitMinWidth` wide, else unified. |
| `splitMinWidth`                 | `number`                                           | With `layout="auto"`: the host width in px from which the view is split. Default 900.                                                                    |
| `collapseUnchanged`             | `boolean \| { margin?: number; minSize?: number }` | Default `true`: 3 lines stay visible around a change, at least 4 lines collapse.                                                                         |
| `comments`                      | `HxDiffComment[]`                                  | Comments to show below their last line. Default none. Changing them does not rebuild the view or close an open draft.                                    |
| `commentable`                   | `boolean`                                          | `true`: a click on a line number opens a comment box. Default `false`; without it the view behaves as before.                                            |
| `findings`                      | `HxDiffFinding[]`                                  | Review findings to show below their last line, the lines marked in the gutter. Default none. Changing them does not rebuild the view.                    |
| `findingActionLabel`            | `string`                                           | Label of a button on each finding box. Default empty: no button.                                                                                         |
| `findingAction`                 | output `{ id, quote }`                             | The button of a finding box was pressed; `quote` is the text of its lines on its side.                                                                   |
| `threads`                       | `HxDiffThread[]`                                   | Review threads to show below their last line. Default none. Changing them does not rebuild the view.                                                     |
| `renderComment`                 | `(text: string) => string`                         | Optional: comment text to HTML (Markdown). The result passes Angular `DomSanitizer` before it is inserted. Default: plain text.                          |
| `replyAdded`                    | output `{ threadId, text }`                        | The reply field at the end of a thread was sent.                                                                                                         |
| `resolvedChange`                | output `{ threadId, resolved }`                    | The resolve button of a thread was pressed.                                                                                                              |
| `commentAdded`                  | output `HxDiffCommentAdded`                        | A comment was written; store it and pass it back through `comments`.                                                                                     |
| `reviewable`                    | `boolean`                                          | `true`: each change has an Accept and a Reject button. Unified layout only; ignored with `layout="split"`. Default `false`.                              |
| `changeDecided`                 | output `{ index, decision }`                       | A change was accepted or rejected; `index` is its position in the initial list of changes and stays stable.                                              |
| `aria-label`, `aria-labelledby` | `string`                                           | The accessible name; it is moved onto the content element.                                                                                               |

## Navigation

The component has methods and signals so an app can build its own controls (it binds the keys itself).

| Member                                | Description                                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `next()`, `previous()`                | Select the next or previous change and scroll it into view. They wrap: after the last comes the first, before the first the last. |
| `changeCount()`                       | The number of changes.                                                                                                            |
| `currentChange()`                     | The 1-based number of the change that holds the cursor; `0` before the first `next()` or when the cursor is outside a change.     |
| `revealLine(line, side = 'modified')` | Scrolls to a 1-based line of the `'original'` or `'modified'` text and expands the collapsed region around it.                    |

```html
<hx-diff-view #diff [original]="before" [modified]="after" layout="auto" />
<button (click)="diff.previous()">Previous</button>
<span>{{ diff.currentChange() }} of {{ diff.changeCount() }}</span>
<button (click)="diff.next()">Next</button>
```

With `layout="auto"` the view follows the width of its host element (a `ResizeObserver`), not of the window, so a resizable panel switches the layout. It is built after the first measurement. `effectiveLayout()` tells which layout is in use.

## Line comments

With `commentable`, a click on a line number opens a draft box below that line; Shift-click extends the range, and the lines of the range are marked. <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>Enter</kbd> or the button saves, <kbd>Esc</kbd> or Cancel closes; an empty text cannot be saved. The view stores nothing: it emits `commentAdded` and the app passes the comment back through `comments`. One draft is open at a time.

```html
<hx-diff-view [original]="before" [modified]="after" commentable [comments]="comments()" (commentAdded)="add($event)" />
```

| Type                 | Fields                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `HxDiffComment`      | `id`, `side` (`'original' \| 'modified'`), `startLine`, `endLine` (1-based), `text`, `author?`, `time?` (ISO 8601 string) |
| `HxDiffCommentAdded` | `side`, `startLine`, `endLine`, `text`, `quote` (the text of those lines on `side`)                                       |

In the unified layout a draft is opened on the modified text; a comment on the `original` side hangs below the matching line of the modified text (its lines are not marked).

**Keyboard.** `openCommentDraft(view)` is a CodeMirror command that opens the draft on the line of the cursor; focus moves into the textarea and back to the editor when the box closes. It returns `false` when comments are off. The app binds the key:

```ts
keymap.of([{ key: 'Mod-Alt-m', run: openCommentDraft }]);
```

Colors come from `--h-*` tokens (`--h-primary-color`, `--h-highlight-background`, `--h-content-border-color`, …).

## Findings

`findings` shows review findings (`HxDiffFinding`: `id`, `side`, `startLine`, `endLine`, `severity` `'blocking' | 'note'`, `title`, `detail?`). Each is a box below its last line with severity (an inline SVG icon and the word Blocking or Note, not color alone), title and detail; its lines get a mark in the line-number gutter. Findings do not need `commentable`. On the same line findings come before comments.

```html
<hx-diff-view [original]="before" [modified]="after" [findings]="findings()" findingActionLabel="Send to agent" (findingAction)="send($event)" />
```

With `findingActionLabel` each box has a button; `findingAction` emits `{ id, quote }`, `quote` being the text of the lines `startLine`..`endLine` on `side`. In the unified layout a finding on the `original` side hangs below the matching line of the modified text (its lines are not marked). A finding outside the text is not shown.

## Threads

`threads` shows review threads (`HxDiffThread`: `id`, `side`, `startLine`, `endLine`, `resolved`, `comments: {id, author, time, text}[]`; `time` is ISO 8601). A thread is one box below its last line with its comments in order, each with author and relative time (`Intl.RelativeTimeFormat`; the full timestamp is in the `title`). A reply field at the end emits `replyAdded { threadId, text }` (Ctrl/Cmd+Enter sends); the app stores the reply and passes the thread back. The button Resolve / Unresolve emits `resolvedChange { threadId, resolved }`. A resolved thread is collapsed to one line and expands on click. Threads do not need `commentable` and can be used together with `comments`; on the same line the order is findings, threads, comments.

```html
<hx-diff-view [original]="before" [modified]="after" [threads]="threads()" [renderComment]="markdown" (replyAdded)="reply($event)" (resolvedChange)="resolve($event)" />
```

`renderComment` lets an app render Markdown. The library passes its result through `DomSanitizer.sanitize(SecurityContext.HTML, …)` before it is inserted, so scripts and event handlers are removed even if the renderer lets them through. Without it the text is plain. A thread outside the text is not shown; in the unified layout a thread on the `original` side hangs below the matching line of the modified text.

## Accept and reject

With `reviewable` each change of the **unified** layout has an Accept and a Reject button (native buttons with an `aria-label`, reachable by Tab, Enter and Space). With `layout="split"` (or `auto` resolved to split) the input is ignored and no buttons show.

```html
<hx-diff-view #diff layout="unified" [reviewable]="true" [original]="before" [modified]="after" (changeDecided)="log($event)" />
<p>{{ diff.pendingChanges() }} pending</p>
<pre>{{ diff.result() }}</pre>
```

- Accept keeps the modified lines, reject restores the original lines.
- `changeDecided` emits `{ index, decision: 'accept' | 'reject' }`; `index` counts in the initial list of changes, so it does not shift after other decisions (type `HxChangeDecision`).
- `result()` is the text after the decisions so far; changes without a decision stay as in `modified`.
- `pendingChanges()` counts the undecided changes. A decided change leaves the list, so `changeCount()` and `currentChange()` count only undecided changes.
- `acceptAll()` and `rejectAll()` decide every undecided change (one `changeDecided` each); they do nothing outside the reviewable unified layout.
- A change of `original`, `modified`, `reviewable` or the layout rebuilds the view and drops the decisions.
- Not included: editing a change by hand, writing the result to disk or Git.

## Behaviour

- The view is rebuilt when `original`, `modified`, the effective layout, `path` or `collapseUnchanged` changes (a resize that keeps the layout does not rebuild). `changeCount()` and `currentChange()` are reset by a rebuild. A theme switch needs no rebuild.
- The language loads lazily; a late result of an earlier input is ignored.
- Both versions may be empty strings (new file, deleted file).
- The view is destroyed with the component.

## Colors

| Variable                                                     | Meaning                           |
| ------------------------------------------------------------ | --------------------------------- |
| `--hx-diff-added-background`, `--hx-diff-removed-background` | the tint of an added/removed line |
| `--hx-diff-added-mark`, `--hx-diff-removed-mark`             | the tint of a changed word        |
| `--hx-diff-added-sign`, `--hx-diff-removed-sign`             | the color of the gutter `+` / `-` |

The defaults for light and dark (`.app-dark`) are set by the component. Override a variable anywhere above it; the override wins in both themes. `hxDiffTheme()` is the same theme as a CodeMirror extension. `HX_DIFF_PALETTE` exports the defaults: `HX_DIFF_PALETTE.added.background.light` (kinds `added`, `removed`; parts `background`, `mark`, `sign`; each `light` and `dark`).

## Accessibility

Added and removed lines are told apart without color: the gutter shows `+` and `-`. The content is read-only (`aria-readonly`); give the host an `aria-label` or `aria-labelledby`.
