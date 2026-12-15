# ADR 0038: Grouped list for the phone in helix-app

- Status: Accepted (2026-12-15)
- Date: 2026-12-14
- Issues: #1648, #1647, #1649
- Builds on: [ADR 0009](0009-type-scale-spacing-form-field-list-row-and-lint-preset.md), [ADR 0012](0012-list-row-roles-tab-stop-and-selected-state.md), [ADR 0014](0014-settings-view-in-helix-desktop.md), [ADR 0036](0036-helix-app-its-split-with-helix-ui-and-tauri-in-helix-tauri.md)

## Context

The phone UI of an app on `hx-mobile-shell` needs a grouped list in the style of the iOS Settings app: menus and the
narrow settings show rows in labelled groups, each row with an optional icon, a value and a chevron. Today
`hx-settings-view` in narrow mode (ADR 0014, #1637) shows the desktop tree, and each app builds its drawer menu
itself. The shell (#1649) and the list (#1647) need one decision first, because `projects/app/src/public-api.ts` is
governed by an ADR path (`governance.adrPaths`).

helix-ui already has `hx-list` and `[hx-list-row]` (ADR 0009, ADR 0012), which give the keyboard and the row roles.
A grouped list is made of those rows, so the question is where the grouping and the phone layout live, not how rows
are drawn.

## Options

1. **A component in helix-ui** (`hx-grouped-list` beside `hx-list`). helix-ui holds components that can appear several
   times on a page and know no app state. A grouped list would fit that rule. It loses here: its only consumers are the
   phone shell and the narrow settings, both in helix-app (ADR 0036 puts the phone UI there), and a new public helix-ui
   API for two consumers adds a second release surface that the web apps on helix-shell do not need. helix-app depends on
   helix-ui, so it can use `hx-list` without a re-export.
2. **The frame entry `@gravionlabs/helix-app/frame`.** It holds the frame components (the shell and the settings view are
   reached from there). It loses: the main entry must not import the frame entry (ADR 0036), and `hx-settings-view` is
   in the main entry, so the list would be unusable there.
3. **No public component.** Each app keeps its own drawer menu. It loses: the grouping, the roles and the chevron would be
   built five times, and `hx-settings-view` in narrow mode would still have no list to render.

## Decision

### Home and names

- The component is in the main entry of `@gravionlabs/helix-app`, in `projects/app/src/lib/list/`, and exported from
  `projects/app/src/public-api.ts`. It depends on helix-ui only for `hx-list` and `[hx-list-row]`.
- Class `HxGroupedList`, selector `hx-grouped-list`.
- Group directive `HxGroupedGroup`, selector `[hxGroupedGroup]`.
- Row directive `HxGroupedRow`, selector `[hxGroupedRow]`, on a `button[hx-list-row]` or `a[hx-list-row]`.

### Template

```html
<hx-grouped-list aria-label="Menu">
  <section hxGroupedGroup>
    <h2 hxGroupedHeader>Account</h2>
    <button hx-list-row type="button" hxGroupedRow>
      <span hxGroupedIcon>…svg…</span>
      Profile
      <span hxGroupedValue>Jane</span>
    </button>
    <a hx-list-row routerLink="/billing" hxGroupedRow [chevron]="false">Billing</a>
    <p hxGroupedFooter>Shown on every device.</p>
  </section>
</hx-grouped-list>
```

### Inputs and outputs

- `HxGroupedList`: `inset` (boolean, default `true`): the groups sit in a rounded inset card, `false` makes them
  full width. The host takes the `aria-label` the app gives; the component has no outputs.
- `HxGroupedGroup`: no input. Its header and footer are content slots, not inputs.
- `HxGroupedRow`: `chevron` (boolean, default `true`): a chevron at the end of the row. A row with `chevron` set to
  `false` is a plain action or a toggle.

### Content projection

- Group `hxGroupedHeader` (a heading, rendered as the group label) and `hxGroupedFooter` (a note under the group).
  Both are optional.
- Row `hxGroupedIcon` (an inline SVG or an icon name resolved by the app's icon registry), `hxGroupedValue` (the value
  at the end, before the chevron) and the default slot (the label).
- Each of these attributes is a directive (`HxGroupedHeader`, `HxGroupedFooter`, `HxGroupedIcon`, `HxGroupedValue`),
  so the app imports it and the group or row can point to its id.

### Roles and keyboard

- `HxGroupedList` applies the `hx-list` directive to its host, so Arrow Up and Down, Home and End move across all groups,
  and the list is one tab stop. The rows keep their native roles (button or link) and `aria-pressed` or
  `aria-current` as ADR 0012 sets them; the group is not a listitem.
- Each group is `role="group"`, labelled by its header (`aria-labelledby` to the header id) and described by its
  footer (`aria-describedby`). A group without a header has no label and needs an `aria-label` from the app.
- The chevron and the icon are `aria-hidden`. The value is read with the label (`aria-describedby` on the row points
  to the value).

### Tokens

- The rows use the list-row tokens of ADR 0009; the type scale and spacing of ADR 0009 apply to the header and footer.
- The inset card uses the surface role of ADR 0004 for raised surfaces and the radius token of the density scale.
- No new token is added by this ADR. #1647 adds one only if the inset card needs a value the existing tokens do not give,
  and then it says so in its own PBI.

### hx-settings-view in narrow mode

With `narrow` and `page` set to `''`, `hx-settings-view` renders its groups with `hx-grouped-list`: one `hxGroupedGroup`
per settings group that has pages, with the group name as header; one row per page with `chevron` set, its label and no
value. Selecting a row sets `page`, as the tree does. The desktop tree and its search are unchanged. Search in narrow
mode renders its matching pages as rows of one group.

## Consequences

- #1647 implements the component and its tests from this ADR and uses it in the narrow settings; #1649 adds the large title and the edge swipe of the shell, without the list. GravionLabs/nixe#1460 uses the list in its drawer.
- helix-ui is not changed. The web apps on helix-shell get the list through helix-app, which they may import without the
  frame.
- Apps that build their drawer menus today can move to `hx-grouped-list`; they are not required to.
- The main entry keeps its rule: it imports no frame component, so `hx-settings-view` renders the list directly.
