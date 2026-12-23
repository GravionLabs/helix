import type { ValueParserParams } from 'ag-grid-community';

/** Bounds for number validation. */
export interface ParseNumberOptions {
  min?: number;
  max?: number;
}

/**
 * Validates a number against optional `min`/`max` bounds.
 * Returns `null` if the value is `null`, `undefined`, `NaN`, or out of bounds.
 *
 * @example
 * ```ts
 * coerceValue(5, { min: 0, max: 10 })  // → 5
 * coerceValue(15, { max: 10 })         // → null
 * coerceValue(null)                    // → null
 * ```
 */
export function coerceValue(
  value: number | null | undefined,
  options?: ParseNumberOptions,
): number | null {
  if (value == null || Number.isNaN(value)) return null;
  if (options?.min != null && value < options.min) return null;
  if (options?.max != null && value > options.max) return null;
  return value;
}

/** Digits with an optional sign, decimal dot and exponent. */
const PLAIN_NUMBER = /^[+-]?(?:Infinity|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/;

/** Converts `text` only when all of it is a number, `NaN` otherwise. */
function toNumber(text: string): number {
  return PLAIN_NUMBER.test(text) ? Number(text) : Number.NaN;
}

/**
 * Locale-aware string-to-number parser.
 * Handles thousand separators and decimal commas for the given locale. Where the
 * locale groups with a space, a normal, no-break and narrow no-break space work.
 * Returns `null` for empty, `null`, or `undefined` input, and for text that is
 * not a number as a whole (`'12abc'`, `'12 €'`).
 *
 * @example
 * ```ts
 * parseNumber('1.234,56', 'de-DE') // → 1234.56
 * parseNumber('1,234.56', 'en-US') // → 1234.56
 * parseNumber('12abc', 'de-DE')    // → null
 * ```
 */
export function parseNumber(
  value: string | null | undefined,
  locale: string,
  options?: ParseNumberOptions,
): number | null {
  if (value == null || value.trim() === '') return null;

  // Derive the symbols from the locale. The number is large because some
  // locales (es-ES) do not group four digits.
  const parts = new Intl.NumberFormat(locale).formatToParts(-1234567.5);
  const symbol = (type: Intl.NumberFormatPartTypes, fallback: string) =>
    parts.find((p) => p.type === type)?.value ?? fallback;
  let group = symbol('group', ',');
  const decimal = symbol('decimal', '.');

  let text = value.trim().replace(symbol('minusSign', '-'), '-');
  if (/^\s$/.test(group)) {
    text = text.replace(/[\u00a0\u202f]/g, ' ');
    group = ' ';
  }

  const [integer, ...fraction] = text.split(decimal);
  const [first, ...groups] = integer.split(group);
  // A group separator stands only between digits of the integer part.
  if (groups.length > 0 && !(/\d$/.test(first) && groups.every((g) => /^\d+$/.test(g)))) {
    return null;
  }

  const normalised = [first + groups.join(''), ...fraction].join('.');
  return coerceValue(toNumber(normalised), options);
}

/**
 * Smart string-to-number parser that detects the decimal separator
 * automatically:
 * - Strings containing a comma (e.g. `'1.234,56'` from spreadsheet paste)
 *   are parsed as German locale (`de-DE`).
 * - All other strings (e.g. `'3.14'` from keyboard input) are read as digits
 *   with an optional decimal dot.
 *
 * Returns `null` for empty, `null`, or `undefined` input, and for text that is
 * not a number as a whole (`'12abc'`, `'12 €'`).
 *
 * @example
 * ```ts
 * parseNumberValue('42')        // → 42
 * parseNumberValue('3.14')      // → 3.14
 * parseNumberValue('1.234,56')  // → 1234.56  (German paste)
 * parseNumberValue(null)        // → null
 * parseNumberValue('5', { min: 10 }) // → null (out of bounds)
 * ```
 */
export function parseNumberValue(
  value: string | null | undefined,
  options?: ParseNumberOptions,
): number | null {
  if (value == null || value.trim() === '') return null;

  const hasComma = value.includes(',');
  if (hasComma) {
    return parseNumber(value, 'de-DE', options);
  }

  return coerceValue(toNumber(value.trim()), options);
}

/**
 * AG Grid `valueParser` adapter — wraps `parseNumberValue` to read
 * `params.newValue`. Drop-in for any editable numeric column.
 *
 * @example
 * ```ts
 * { field: 'quantity', editable: true, valueParser: numberValueParser }
 * // or with bounds:
 * { field: 'pct', editable: true, valueParser: (p) => numberValueParser(p, { min: 0, max: 100 }) }
 * ```
 */
export function numberValueParser(
  params: ValueParserParams,
  options?: ParseNumberOptions,
): number | null {
  return parseNumberValue(params.newValue as string | null | undefined, options);
}
