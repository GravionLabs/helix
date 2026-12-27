# Dashboards

Deep dive of the [UX style guide](STYLEGUIDE.md): read it when you add or change a page of figures or a chart. Actions
follow [components.md](components.md), color [color.md](color.md).

## The answer first

- The first thing on the page answers whether something is wrong. If so, an
  [`hx-message`](../components/message.md) with `severity="error"` or `"warn"` says what, with the way to it; if not,
  one with `severity="success"` says so in one line.
- While the figures load, the page shows [`hx-skeleton`](../components/skeleton.md)s and gives no answer yet. A figure
  that could not be loaded is never read as "all is well": the message says what is missing and offers a retry.

## Cards

- Figures of equal kind are [`hx-stat-card`](../components/stat-card.md)s in one CSS grid with `--h-space-4` between
  them. The cards of a row of the grid have the same height; the app sets no `align-items` or height on them.
- A card has a name (`label`), a value (`value`), its change (`trend` with a `trendLabel` that says since when) and
  one way on: a single `a[hx-button]` with `variant="link"` as content of the card. A card without a change says
  nothing in its place.
- A card with a judgment ([Color](#color)) also says it in a short [`hx-tag`](../components/tag.md) as content of
  the card.
- A figure that is not known shows a text such as "No data" as its `value`, never `0`.

```html
<div class="figures">
  <hx-stat-card label="Failed jobs" [value]="3" severity="danger" icon="pi pi-exclamation-triangle">
    <hx-tag severity="danger">Check today</hx-tag>
    <a hx-button variant="link" routerLink="/jobs" [queryParams]="{ state: 'failed' }">Show failed jobs</a>
  </hx-stat-card>
</div>
```

```css
.figures {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: var(--h-space-4);
}
```

## Explanations

- What a figure means or how it is counted is shown on demand: an icon-only `hx-button` with `variant="outlined"`,
  `severity="secondary"` and an `aria-label`, which opens an [`hx-popover`](../components/popover.md). No card carries a paragraph, and no
  explanation is only in a tooltip.

## Color

- Color says a judgment (good, warning, wrong) and nothing else: `severity` of `hx-stat-card`,
  [`hx-tag`](../components/tag.md) or `hx-message`, with a text or icon next to it ([Status](color.md#status)).
- The `severity` of a stat card colors only its icon box: a card with a judgment has an `icon` and says the judgment
  in a text. A card without one has no `icon`, because the default `severity` draws the box in the accent color.
- A chart does not draw its figures in the accent color; see [Not carried yet](#not-carried-yet).

## How many figures

- The first screen shows at most about 8 figures without scrolling, in the grid of `hx-stat-card`s above. More sit
  further down or behind the way on of a card.

## Not carried yet

These have no Helix carrier and are therefore no rule yet, tracked in
[#1789](https://github.com/GravionLabs/helix/issues/1789):

- A chart that is not in the accent color: [`hx-chart`](../components/chart.md) gives the first dataset
  `--h-primary-color`, and there is no token for a neutral series.
- A trend colored by judgment: `hx-stat-card` colors it by direction, so a rise is the success color also where a rise
  is bad. Until then such a figure shows no `trend`, and its change is a text in the content of the card.
