import type { ValueFormatterParams } from 'ag-grid-community';

/**
 * The row type of the formatters. A formatter only reads the value, so it must fit a column of any row type;
 * `unknown` would make it unusable in a typed `ColDef<Row>` (the row node type is invariant).
 */
export type AnyRow = any;

/** Type alias for AG Grid's `ValueFormatterParams`, used by all formatter functions. */
export type AgGridFormatterParams<TData = AnyRow, TValue = unknown> = ValueFormatterParams<
  TData,
  TValue
>;

// ── Number formatters ──────────────────────────────────────────────────────

/**
 * Formats a numeric cell value using the system locale (`toLocaleString`).
 * Returns `''` for `null`, `undefined`, or `NaN`.
 *
 * @example
 * ```ts
 * { field: 'amount', valueFormatter: numberFormatter }
 * ```
 */
export function numberFormatter(
  params: AgGridFormatterParams<AnyRow, number | null | undefined>,
): string {
  const v = params.value;
  if (v == null || Number.isNaN(v)) return '';
  return v.toLocaleString();
}

/**
 * Returns the raw string representation of a number without any locale
 * formatting. Returns `''` for `null` or `undefined`.
 *
 * @example
 * ```ts
 * { field: 'id', valueFormatter: rawNumberFormatter }
 * ```
 */
export function rawNumberFormatter(
  params: AgGridFormatterParams<AnyRow, number | null | undefined>,
): string {
  const v = params.value;
  if (v == null) return '';
  return v.toString();
}

/**
 * Formats a number using a caller-supplied `Intl.NumberFormat` instance,
 * allowing full control over locale, currency, fraction digits, etc.
 * Returns `''` for `null` or `undefined`.
 *
 * @example
 * ```ts
 * const fmt = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2 });
 * { field: 'price', valueFormatter: (p) => intlNumberFormatter(p, fmt) }
 * ```
 */
export function intlNumberFormatter(
  params: AgGridFormatterParams<AnyRow, number | null | undefined>,
  numberFormat: Intl.NumberFormat,
): string {
  const v = params.value;
  if (v == null || Number.isNaN(v)) return '';
  return numberFormat.format(v);
}

/**
 * Factory that returns a currency formatter closure using `Intl.NumberFormat`
 * with `style: 'currency'`. Defaults to EUR / de-DE.
 * Returns `''` for `null`, `undefined`, or `NaN`.
 *
 * @example
 * ```ts
 * { field: 'revenue', valueFormatter: currencyFormatter() }           // '1.234,50 €'
 * { field: 'price',   valueFormatter: currencyFormatter('USD','en-US') } // '$99.90'
 * ```
 */
export function currencyFormatter(
  currencyCode = 'EUR',
  locale = 'de-DE',
): (params: AgGridFormatterParams<AnyRow, number | null | undefined>) => string {
  const fmt = new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode });
  return (params) => {
    const v = params.value;
    if (v == null || Number.isNaN(v)) return '';
    return fmt.format(v);
  };
}

// ── Date and time formatters ───────────────────────────────────────────────

type DateInput = Date | string | null | undefined;

function toDate(value: DateInput): Date | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const DATE_FIELDS: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

const TIME_FIELDS: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

/**
 * Creates the `Intl.DateTimeFormat` of a factory. `options` are merged over the default fields;
 * `dateStyle` and `timeStyle` replace them, because `Intl` does not allow both.
 */
function createDateFormat(
  fields: Intl.DateTimeFormatOptions,
  locale: string | undefined,
  timeZone: string | undefined,
  options: Intl.DateTimeFormatOptions = {},
): Intl.DateTimeFormat {
  const base = options.dateStyle || options.timeStyle ? {} : fields;
  return new Intl.DateTimeFormat(locale, {
    ...base,
    ...options,
    timeZone: timeZone ?? options.timeZone,
  });
}

const TIME_PARTS = new Set<string>([
  'dayPeriod',
  'hour',
  'minute',
  'second',
  'fractionalSecond',
  'timeZoneName',
]);

/** Joins the parts of a date-time, without the comma a locale puts between the date and the time. */
function joinDateTime(parts: Intl.DateTimeFormatPart[]): string {
  return parts
    .map((part, i) => {
      const before = parts[i - 1];
      const after = parts[i + 1];
      const betweenDateAndTime =
        part.type === 'literal' &&
        before &&
        after &&
        TIME_PARTS.has(before.type) !== TIME_PARTS.has(after.type);
      // Latin and Arabic commas; other text, such as the dot that ends a Korean date, stays.
      return betweenDateAndTime ? part.value.replace(/\s*[,\u060c]\s*/, ' ') : part.value;
    })
    .join('');
}

/**
 * Factory that returns a date formatter for a locale and time zone. Omitted, both are those of
 * the browser. By default the day and month have two digits: `'15.06.2024'` for `de-DE`,
 * `'06/15/2024'` for `en-US`.
 * The formatter accepts a `Date` or ISO string and returns `''` for `null`, `undefined`, or
 * invalid dates. A malformed locale or unknown time zone throws a `RangeError` in the factory.
 *
 * @example
 * ```ts
 * { field: 'date', valueFormatter: dateFormatter('en-US', 'America/New_York') }
 * { field: 'date', valueFormatter: dateFormatter('en-US', 'UTC', { month: 'short' }) }
 * ```
 */
export function dateFormatter(
  locale?: string,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions,
): (params: AgGridFormatterParams<AnyRow, DateInput>) => string {
  const fmt = createDateFormat(DATE_FIELDS, locale, timeZone, options);
  return (params) => {
    const d = toDate(params.value);
    return d ? fmt.format(d) : '';
  };
}

/**
 * Like {@link dateFormatter}, for date and time with seconds, separated by a space:
 * `'15.06.2024 12:30:00'` for `de-DE`.
 *
 * @example
 * ```ts
 * { field: 'updatedAt', valueFormatter: dateTimeFormatter('de-DE', 'Europe/Berlin') }
 * ```
 */
export function dateTimeFormatter(
  locale?: string,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions,
): (params: AgGridFormatterParams<AnyRow, DateInput>) => string {
  const fields: Intl.DateTimeFormatOptions = { ...DATE_FIELDS, ...TIME_FIELDS, second: '2-digit' };
  const fmt = createDateFormat(fields, locale, timeZone, options);
  return (params) => {
    const d = toDate(params.value);
    return d ? joinDateTime(fmt.formatToParts(d)) : '';
  };
}

/**
 * Like {@link dateFormatter}, for the time with hour and minute: `'12:30'` for `de-DE`.
 *
 * @example
 * ```ts
 * { field: 'startTime', valueFormatter: timeFormatter('en-US', 'Asia/Tokyo') }
 * ```
 */
export function timeFormatter(
  locale?: string,
  timeZone?: string,
  options?: Intl.DateTimeFormatOptions,
): (params: AgGridFormatterParams<AnyRow, DateInput>) => string {
  const fmt = createDateFormat(TIME_FIELDS, locale, timeZone, options);
  return (params) => {
    const d = toDate(params.value);
    return d ? fmt.format(d) : '';
  };
}

// ── CET date formatters ────────────────────────────────────────────────────

const cetDateFormat = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const cetDateTimeFormat = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const cetTimeFormat = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Formats a `Date` or ISO string as a CET date: `'15.06.2024'`.
 * Returns `''` for `null`, `undefined`, or invalid dates.
 *
 * @example
 * ```ts
 * { field: 'date', valueFormatter: cetDateFormatter }
 * ```
 */
export function cetDateFormatter(params: AgGridFormatterParams<AnyRow, DateInput>): string {
  const d = toDate(params.value);
  return d ? cetDateFormat.format(d) : '';
}

/**
 * Formats a `Date` or ISO string as a CET date-time: `'15.06.2024 12:30:00'`.
 * Returns `''` for `null`, `undefined`, or invalid dates.
 *
 * @example
 * ```ts
 * { field: 'updatedAt', valueFormatter: cetDateTimeFormatter }
 * ```
 */
export function cetDateTimeFormatter(params: AgGridFormatterParams<AnyRow, DateInput>): string {
  const d = toDate(params.value);
  if (!d) return '';
  // Intl formats date and time parts separated by ', ' in de-DE — replace with ' '
  return cetDateTimeFormat.format(d).replace(', ', ' ');
}

/**
 * Formats a `Date` or ISO string as a CET time: `'12:30'`.
 * Returns `''` for `null`, `undefined`, or invalid dates.
 *
 * @example
 * ```ts
 * { field: 'startTime', valueFormatter: cetTimeFormatter }
 * ```
 */
export function cetTimeFormatter(params: AgGridFormatterParams<AnyRow, DateInput>): string {
  const d = toDate(params.value);
  return d ? cetTimeFormat.format(d) : '';
}
