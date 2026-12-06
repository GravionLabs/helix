# ADR 0037: Editor area tab model, its persisted state and the `hx-tab-bar` additions

- Status: Proposed
- Date: 2026-12-06
- Issues: #1474, #1480
- Builds on: [ADR 0035](0035-hx-splitter-shared-resize-handle.md), [ADR 0036](0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)

## Context

ADR 0036 puts the tab model and the split tree of the editor area into `@gravionlabs/helix-app` and leaves
`hx-tab-bar` and `hx-splitter` in helix-ui. It does not say what that model looks like. Three apps answer it
differently: poimen (`core/editor-tabs.ts`, `editor-layout.ts`), nixe (`core/tabs/tabs.service.ts`, `layout.ts`) and
mcp-studio (`ui/tabs/workspace-tabs.service.ts`). The PBIs of the Feature that implements this add exports to
`projects/desktop/src/public-api.ts` and tokens under `projects/tokens/src/`, both governed by ADR paths, so the shape
is decided once here.

## Decision

### Tab identity

- A tab is an `id` chosen by the app plus `pinned`.
- An `id` is unique across all groups of the editor area. Opening an id that is already open activates its one tab,
  wherever it is (poimen, mcp-studio). An app that shows the same item in two groups (nixe's "same note in both panes")
  gives each tab its own id.

### `pinned`

- `pinned: true` is a kept tab.
- `pinned: false` is the preview tab. A group has at most one; opening another item as preview replaces it in place.
- A tab is pinned when it is moved (between positions, groups or by a split), when it is double clicked, or when the app
  pins it after an edit or a save (poimen `move`, `moveToGroup`, `split`; nixe `moveTab`, `pinOf`).

### Operations

- Opening an open id activates it.
- Closing the active tab activates its right neighbour, else its left one (poimen, nixe). mcp-studio takes the left one;
  the model follows poimen and nixe.
- Close others, close to the right and close all work per group. A check (`canClose`) tells whether there is anything to
  close (nixe `closeOthers`, `closeToTheRight`, `closeAll`, `canClose`).
- A group holds at most a tab limit of tabs. The app sets it with `provideHxEditorTabs({ tabLimit })`; without it there
  is no limit (nixe sets 50, its `MAX_TABS`). An open beyond the limit is rejected and reported, not thrown. The limit
  also applies when a snapshot is restored.

### Groups and layout

- The editor area has groups and one focused group.
- The last tab of a group removes the group, unless it is the only group. The focus then goes to the next group in
  reading order, else to the previous one (poimen `removeEmpty`).
- The layout is a split tree. A `LayoutNode` is either a group or a split with `row` or `column`, any number of children
  (n-ary), and a fraction per child (poimen `LayoutNode`). nixe's two panes with one `ratio` are the tree with one row
  split.
- Fractions of a split sum to 1. The editor area converts a share to px with the measured extent of the split when it
  feeds `hx-splitter`.

### Persisted state

The model stores nothing itself. The app, or the layout state of #1416, keeps a snapshot:

- `version`: a number. An unknown version is not read.
- `groups`: each with its tabs (`id`, `pinned`) and its active tab.
- `layout`: the split tree with the sizes (fractions).
- `focusedGroup`: the id of the focused group.

The snapshot is read back defensively (poimen `parseEditor`, nixe `sanitizeLayout`). Anything inconsistent, such as an
unknown version, a tab id in two groups, a reference to a missing group, or a fraction that does not sum to 1, starts a
blank editor area. It never raises an error.

### `hx-tab-bar` additions

The model needs these in helix-ui. They are added to `hx-tab-bar` (`projects/ui/src/lib/tab-bar/`) and to no other
component:

- T1 `icon` on `HxTabBarItem`, drawn in the tab and in the all-tabs menu (poimen).
- T2 `note`: a quiet mark after the label with a tooltip (poimen `hostNote`).
- T3 `unread` is part of the accessible name of the tab ("Unread", as poimen names it).
- T4 the all-tabs menu marks the active tab and an unread one.
- T5 tab width: the strip shares its width equally between the tabs, each between 144 px and 320 px, and scrolls only
  when all tabs are at the minimum. The minimum is the new token `tabbar.tab.minWidth`. The maximum stays
  `--h-tabbar-tab-max-width`.
- T6 reveal: the active tab is scrolled into view when the active id changes or the user activates a tab, not on every
  change of `tabs`. A tab opened in the background is revealed once the pointer has left the strip.

`hx-tab-bar` already has the rest of poimen's behaviour: `tabs` with `id`, `label`, `group`, `preview`, `title`,
`attention`, `unread`; `groupId`; `menu` with `appliesTo`, `closed`, `pinned` (double click), `moved`, `received`
(drag between bars), `menuAction`; the `#tabContent` template; projected actions; scroll buttons; wheel scrolling;
the all-tabs menu; middle click and Delete closing; arrow keys. It adds `modified`, `missing`, Home and End, Ctrl+W, the
Menu key and Shift+F10, focus on the neighbour after a close by key, and `[(value)]` instead of `activeId` and
`selected`.

### `hx-splitter` needs no change

Gap S1 (the container of N panes and the fraction arithmetic) is closed in helix-app, not in helix-ui. `hx-splitter`
keeps `value` (px of one area), `min`, `max` and `step`, which are enough for the editor area.

### Out of scope

These gaps are known and are not closed by this ADR:

- The tooltip is shown only when the label is truncated (poimen `hxTooltipWhenTruncated` on `hx-tooltip`). `hx-tab-bar`
  uses a native `title`.
- A menu entry can be `disabled` with a reason string. poimen's tab menu passes booleans only (`tab-menu.ts`).
- The keyboard step of the splitter is `step` px, and 4 times that with Shift. poimen uses 2 % and 10 %.
- `aria-valuenow` of the splitter is px, not percent.
- The grip of the splitter is the one of ADR 0035 (three squares), not poimen's bar.

## Consequences

- One model for poimen, nixe, mcp-studio and the next editor areas. The apps migrate to it in their own issues.
- The model is pure state: it can be tested without a DOM, and the app owns persistence.
- `hx-tab-bar` gets six additions and one token. Existing consumers of `hx-tab-bar` see the reveal change (T6) and the
  tab width change (T5); both are the behaviour the apps already have.
- An invalid snapshot loses the layout. The cost is accepted, because restoring a partly valid layout would show a state
  nobody chose.

## Alternatives

- Tab ids unique per group, with the same item allowed in two groups: rejected. Opening an open item would then need a
  rule for which tab to activate, and poimen and mcp-studio would need a change.
- Closing the active tab activates the left neighbour (mcp-studio): rejected, two of the three apps use the right one.
- Store the model in helix-ui: rejected, helix-ui would get app-wide state (ADR 0036).
- Keep `hx-tab-bar` as it is and let each app draw the icon, note and widths: rejected, the three apps would copy the
  same code, and the tab bar is the one component all of them share.
