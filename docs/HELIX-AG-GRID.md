# Helix AG Grid

`@gravionlabs/helix-ag-grid` holds the AG Grid helpers for Helix applications: the Helix theme, locale-aware value formatters, robust
number parsing for editable cells, and shared cell styles. Interactive tables (sorting, filtering,
paging, selection, row actions) use AG Grid Community through this package; small static tables use
`table[hx-table]` of `@gravionlabs/helix-ui`.

## Installation

```bash
npm install @gravionlabs/helix-ag-grid
```

Peer dependencies: `@angular/core >=22`, `ag-grid-angular >=33`, `ag-grid-community >=33`.

## Theme

`helixGridTheme` is AG Grid's Quartz theme with its parameters pointed at the Helix design tokens. It needs no
stylesheet:

```ts
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { helixGridTheme } from '@gravionlabs/helix-ag-grid';

ModuleRegistry.registerModules([AllCommunityModule]);

@Component({ template: `<ag-grid-angular [theme]="theme" [rowData]="rows" [columnDefs]="columns" />` })
class Grid { theme = helixGridTheme; }
```

Every colour is a `var(--h-*)` reference (`--h-content-background`, `--h-text-color`, `--h-primary-color`, …), so the
grid follows dark mode (`.app-dark`) and a primary colour that changes at runtime without any code. Refine it with
`helixGridTheme.withParams({ rowHeight: 36 })`.

The theme needs no stylesheet because AG Grid injects its CSS at runtime as `<style>` elements, so a content security
policy has to allow inline styles. In a Tauri app that also means `"dangerousDisableAssetCspModification": ["style-src"]`;
otherwise the grid shows its headers as stacked text without rows. See
[Tauri content security policy](HELIX-APP.md#tauri-content-security-policy).

**Why the Theming API and not CSS variables:** since AG Grid 33 the default theme is configured through the `theme`
grid option; the `--ag-*` CSS custom properties only drive the legacy `ag-theme-*` classes (`theme="legacy"`). The
Theming API takes `var()` references as parameter values, is typed, and needs no stylesheet. The package still ships
`styles.css` with a `.helix-ag-grid` class for grids that remain on a legacy theme (also `--h-*` only); add it to the
global styles only then:

```json
// angular.json
"styles": ["node_modules/@gravionlabs/helix-ag-grid/styles.css", "src/styles.scss"]
```

AG Grid 37 deprecates legacy themes, and with them the `.helix-ag-grid` class. Both still work in 37; move such grids
to `helixGridTheme`.

## AG Grid 37

Helix is developed with AG Grid 37; the peer range stays `>=33`. A Helix app that upgrades notices these changes, see
the [migration guide](https://www.ag-grid.com/angular-data-grid/upgrading-to-ag-grid-37/):

- **Legacy themes** are deprecated, and with them the `.helix-ag-grid` class (see [Theme](#theme)).
- **Row selection:** Space on a non-checkbox cell no longer selects the row unless `enableClickSelection` is on in
  `rowSelection`.
- **CSV export:** `exportDataAsCsv` returns a promise; await it or handle its rejection.
- **Rows:** row borders are drawn on the row, rows fill the full grid width and cells have no transparent border any
  more. Check your own CSS that targets `.ag-row` or `.ag-cell`.

## Data grids

The demo page "Helix UI Data grid" shows everything below.

- **Columns:** `columnDefs` with the Helix formatters (`valueFormatter: currencyFormatter('EUR')`) and
  `cellStyle: numberCellStyle`; `defaultColDef: { sortable: true, filter: true, resizable: true }`; text and number
  filters with `filter: 'agTextColumnFilter' | 'agNumberColumnFilter'`.
- **Row selection:** `[rowSelection]="{ mode: 'multiRow' }"` (add `checkboxes` / `headerCheckbox` as needed; a
  checkbox column is on by default).
- **Row actions:** a cell renderer component built from `button[hx-button]`; hand it the callback through the grid's
  `[context]` and read `params.context` in the renderer.
- **Status tags:** a cell renderer that renders `<hx-tag [severity]="…">` from the cell value.
- **Pagination:** `[pagination]="true" [paginationPageSize]="5" [paginationPageSizeSelector]="[5, 10]"`.
- **Quick filter:** `[quickFilterText]="text()"` bound to an `input[hx-input]`.
- **Empty and loading:** `[loading]="loading()"` shows the loading overlay; an empty `rowData` shows "No Rows To Show"
  (change the text with `localeText`).

```ts
@Component({ standalone: true, imports: [HxTag], template: `<hx-tag [value]="status()" [severity]="severity()" rounded />` })
class StatusCell implements ICellRendererAngularComp {
  status = signal(''); severity = signal<HxTagSeverity>('primary');
  agInit(p: ICellRendererParams) { this.refresh(p); }
  refresh(p: ICellRendererParams) { this.status.set(p.value); this.severity.set(MAP[p.value]); return true; }
}
```

**Community only.** Everything the demo CRUD and table pages need is in AG Grid Community (MIT): sorting, column
filters, quick filter, pagination, row selection with checkboxes, cell renderers and editors, column resizing,
moving and pinning, CSV export, overlays. These are **Enterprise** features and are left out: row grouping and
aggregation, pivoting, master/detail, Excel export, range selection and the clipboard range, integrated charts, the
side bar and tool panels, the set filter, the multi filter, the server-side row model, the status bar.

## Formatters

`Intl`-based value formatters for column definitions:

| Export                                                           | Formats                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------- |
| `numberFormatter` / `rawNumberFormatter` / `intlNumberFormatter` | Numbers (grouped, raw, or custom `Intl.NumberFormat` options) |
| `currencyFormatter`                                              | Currency values                                               |
| `dateFormatter` / `timeFormatter` / `dateTimeFormatter`          | Dates/times in a chosen locale and time zone                  |
| `cetDateFormatter` / `cetTimeFormatter` / `cetDateTimeFormatter` | Dates/times in `de-DE` and `Europe/Berlin`                    |

```ts
import { currencyFormatter } from '@gravionlabs/helix-ag-grid';

const columnDefs: ColDef[] = [
  { field: 'price', valueFormatter: currencyFormatter('EUR') },
];
```

### Dates and times

`dateFormatter`, `dateTimeFormatter` and `timeFormatter` are factories with the parameters
`(locale?, timeZone?, options?)`. Without a locale or time zone they use those of the browser. They accept a `Date` or an
ISO string and give `''` for `null`, `undefined` and invalid dates. A malformed locale or an unknown time zone throws a
`RangeError` when the factory is called.

```ts
import { dateFormatter, dateTimeFormatter, timeFormatter } from '@gravionlabs/helix-ag-grid';

const columnDefs: ColDef[] = [
  { field: 'date', valueFormatter: dateFormatter('en-US', 'America/New_York') }, // '06/15/2024'
  { field: 'updatedAt', valueFormatter: dateTimeFormatter('de-DE', 'Europe/Berlin') }, // '15.06.2024 12:30:00'
  { field: 'start', valueFormatter: timeFormatter() }, // locale and time zone of the browser
  { field: 'due', valueFormatter: dateFormatter('en-US', 'UTC', { dateStyle: 'long' }) }, // 'June 15, 2024'
];
```

`options` are `Intl.DateTimeFormatOptions`, merged over the default fields. `dateStyle` and `timeStyle` replace the
default fields, so `dateTimeFormatter` then needs both to show date and time.

See `AgGridFormatterParams` for the accepted parameter shape.

## Parsers

Number parsing for cell editing. The demo page "AG Grid → Editing" shows the accepted formats, bounds and what
happens to rejected input. Give the column a text editor (`cellEditor: 'agTextCellEditor'`, `cellDataType: false`):
AG Grid's number editor does not take `1.234,56`.

- `parseNumber(value, locale, options?)` — parses a number string with the separators of `locale`. Where the locale groups with a space, a normal, no-break and narrow no-break space are accepted.
- `parseNumberValue(value, options?)` — a string with a comma is read as `de-DE`, any other as digits with an optional decimal dot.
- `numberValueParser` — drop-in `valueParser` for numeric columns.
- `coerceValue(value, options?)` — returns the number, or `null` when it is missing, `NaN` or out of bounds.

Text that is not a number as a whole (`12abc`, `12 €`, `12%`) gives `null`.

`ParseNumberOptions` holds the bounds `min` and `max`.

## Cell Styles

- `numberCellStyle` — right-aligns numeric cells and colors non-zero values with `--h-green-500`.
