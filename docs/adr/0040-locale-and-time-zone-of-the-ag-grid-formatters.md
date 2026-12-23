# ADR 0040: Locale and time zone of the helix-ag-grid formatters

- Status: Proposed
- Date: 2026-12-23
- Issues: #1707, #1703

## Context

`@gravionlabs/helix-ag-grid` has formatters for AG Grid's `valueFormatter`. The number and currency formatters take a
locale: `currencyFormatter(currencyCode = 'EUR', locale = 'de-DE')` is a factory. The date formatters
(`cetDateFormatter`, `cetDateTimeFormatter`, `cetTimeFormatter`) are plain functions fixed to `de-DE` and
`Europe/Berlin`. No record says how helpers of this package take a locale or a time zone, so #1703 would invent its own
convention. This ADR decides it before #1703 adds date and time formatters with a locale and a time zone.

## Decision

- Three factories in `projects/ag-grid/src/lib/formatters/ag-grid-formatters.ts`, exported from
  `projects/ag-grid/src/public-api.ts`, each returning a `valueFormatter` closure in the manner of `currencyFormatter`:
  - `dateFormatter(locale?: string, timeZone?: string)`: a date as the locale writes it with two-digit day and month,
    for `de-DE` `'15.06.2024'`, for `en-US` `'06/15/2024'`.
  - `dateTimeFormatter(locale?: string, timeZone?: string)`: the date and the time of the same locale, with the date and
    the time separated by one space, for `de-DE` `'15.06.2024 12:30:00'`.
  - `timeFormatter(locale?: string, timeZone?: string)`: the time of the locale with two-digit hour and minute, for
    `de-DE` `'12:30'`.
- Each factory takes `options?: Intl.DateTimeFormatOptions` as a third parameter, as #1703 requires. They are merged
  over the fields above; `dateStyle` and `timeStyle` replace those fields, because `Intl` does not allow both. The
  `timeZone` parameter wins over `options.timeZone`.
- `locale` and `timeZone` are optional. Omitted or `undefined` means the browser's locale and the browser's time zone, read when
  the factory is called (the defaults of `Intl.DateTimeFormat`, not a value hard-coded in the package).
- A malformed locale tag (`de_DE`) or an unknown time zone (`Foo/Bar`) throws a `RangeError` at the factory call, as
  `Intl` does. A well-formed locale without locale data (`xx-XX`) does not throw: the formatter falls back to the
  runtime's default locale, as `Intl` does. A null, `undefined` or invalid date value returns `''` at format time, as the
  `cet*` formatters do.
- The formatters accept a `Date` or an ISO string, like the `cet*` formatters.
- The `cet*` formatters stay unchanged. They are the fixed shortcut for `de-DE` and `Europe/Berlin`: `cetDateFormatter`
  gives what `dateFormatter('de-DE', 'Europe/Berlin')` gives. A later ADR may deprecate them; this one does not.
- Usage: `{ field: 'date', valueFormatter: dateFormatter('en-US', 'America/New_York') }`.

## Options

- **An app-wide locale provider**: a module-level setting, or an injection token that the formatters read. Rejected.
  The formatters are plain functions in a `ColDef`, outside any injection context, so they would read a global. One
  setting would then change every grid of the page, and a test of one app would leak into another. A grid that shows a
  date in another zone than its neighbour would need a second setting, which a global cannot give.
- **More fixed formatters** (`cetDate…`, `nyDate…`, one per zone and locale). Rejected. The names multiply with every
  zone and locale, a user's own locale is never covered, and each new combination needs a release of the package.
- **No new API**: apps write their own `valueFormatter` with `Intl.DateTimeFormat`. Rejected. Each app repeats the
  creation of the formatter, the handling of null and invalid dates and the separator of the date-time formatter, and
  the package would keep the date formatting problem it exists to solve.

## Consequences

- #1703 implements the three factories from this record, with tests next to the existing formatter tests in
  `ag-grid-formatters.spec.ts`, and exports them from `public-api.ts`.
- The browser defaults make the formatters follow the user's machine when no locale is given. A grid that needs the same
  output on every machine passes both parameters.
- The change is additive: no existing export changes its signature or output.
