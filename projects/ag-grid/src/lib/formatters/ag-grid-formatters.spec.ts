import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgGridFormatterParams } from './ag-grid-formatters';
import {
  cetDateFormatter,
  cetDateTimeFormatter,
  cetTimeFormatter,
  currencyFormatter,
  dateFormatter,
  dateTimeFormatter,
  intlNumberFormatter,
  numberFormatter,
  rawNumberFormatter,
  timeFormatter,
} from './ag-grid-formatters';

// ValueFormatterParams is invariant in TValue, so the helpers must produce the
// exact value types the formatters declare.
type NumberInput = number | null | undefined;
type DateInput = Date | string | null | undefined;

function params(value: NumberInput): AgGridFormatterParams<unknown, NumberInput> {
  return { value } as AgGridFormatterParams<unknown, NumberInput>;
}

function dateParams(value: DateInput): AgGridFormatterParams<unknown, DateInput> {
  return { value } as AgGridFormatterParams<unknown, DateInput>;
}

// ── numberFormatter ──────────────────────────────────────────────────────────

describe('numberFormatter', () => {
  it('formats a number using toLocaleString', () => {
    const result = numberFormatter(params(1234));
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('returns empty string for null', () => {
    expect(numberFormatter(params(null))).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(numberFormatter(params(undefined))).toBe('');
  });

  it('returns empty string for NaN', () => {
    expect(numberFormatter(params(Number.NaN))).toBe('');
  });
});

// ── rawNumberFormatter ───────────────────────────────────────────────────────

describe('rawNumberFormatter', () => {
  it('returns raw string representation', () => {
    expect(rawNumberFormatter(params(3.14))).toBe('3.14');
  });

  it('returns empty string for null', () => {
    expect(rawNumberFormatter(params(null))).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(rawNumberFormatter(params(undefined))).toBe('');
  });
});

// ── intlNumberFormatter ──────────────────────────────────────────────────────

describe('intlNumberFormatter', () => {
  const fmt = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2 });

  it('formats using the supplied Intl.NumberFormat', () => {
    expect(intlNumberFormatter(params(1234.5), fmt)).toBe('1.234,50');
  });

  it('returns empty string for null', () => {
    expect(intlNumberFormatter(params(null), fmt)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(intlNumberFormatter(params(undefined), fmt)).toBe('');
  });

  it('returns empty string for NaN', () => {
    expect(intlNumberFormatter(params(Number.NaN), fmt)).toBe('');
  });
});

// ── currencyFormatter ────────────────────────────────────────────────────────

describe('currencyFormatter', () => {
  it('formats with default EUR/de-DE', () => {
    const fmt = currencyFormatter();
    const result = fmt(params(1234.5));
    expect(result).toContain('1.234,50');
    expect(result).toContain('€');
  });

  it('formats with custom currency and locale', () => {
    const fmt = currencyFormatter('USD', 'en-US');
    const result = fmt(params(99.9));
    expect(result).toContain('$');
    expect(result).toContain('99.90');
  });

  it('returns empty string for null', () => {
    expect(currencyFormatter()(params(null))).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(currencyFormatter()(params(undefined))).toBe('');
  });

  it('returns empty string for NaN', () => {
    expect(currencyFormatter()(params(Number.NaN))).toBe('');
  });
});

// ── CET date formatters ──────────────────────────────────────────────────────

// Use a fixed UTC timestamp: 2024-06-15T10:30:45Z
// In Europe/Berlin (UTC+2 in summer) that is 12:30:45 on 15.06.2024
const UTC_DATE = new Date('2024-06-15T10:30:45Z');
const UTC_ISO = '2024-06-15T10:30:45Z';

describe('cetDateFormatter', () => {
  it('formats a Date as dd.MM.yyyy in CET', () => {
    expect(cetDateFormatter(dateParams(UTC_DATE))).toBe('15.06.2024');
  });

  it('formats an ISO string as dd.MM.yyyy in CET', () => {
    expect(cetDateFormatter(dateParams(UTC_ISO))).toBe('15.06.2024');
  });

  it('returns empty string for null', () => {
    expect(cetDateFormatter(dateParams(null))).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(cetDateFormatter(dateParams(undefined))).toBe('');
  });

  it('returns empty string for an invalid date string', () => {
    expect(cetDateFormatter(dateParams('not-a-date'))).toBe('');
  });
});

describe('cetDateTimeFormatter', () => {
  it('formats a Date as dd.MM.yyyy HH:mm:ss in CET', () => {
    expect(cetDateTimeFormatter(dateParams(UTC_DATE))).toBe('15.06.2024 12:30:45');
  });

  it('formats an ISO string as dd.MM.yyyy HH:mm:ss in CET', () => {
    expect(cetDateTimeFormatter(dateParams(UTC_ISO))).toBe('15.06.2024 12:30:45');
  });

  it('returns empty string for null', () => {
    expect(cetDateTimeFormatter(dateParams(null))).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(cetDateTimeFormatter(dateParams(undefined))).toBe('');
  });
});

// ── Date and time factories ──────────────────────────────────────────────────

// Some ICU versions put a narrow no-break space before AM/PM.
const plain = (text: string) => text.replaceAll('\u202f', ' ');

describe('dateFormatter', () => {
  it('formats in de-DE', () => {
    expect(dateFormatter('de-DE', 'Europe/Berlin')(dateParams(UTC_ISO))).toBe('15.06.2024');
  });

  it('formats in en-US', () => {
    expect(dateFormatter('en-US', 'America/New_York')(dateParams(UTC_DATE))).toBe('06/15/2024');
  });

  it('gives the day of the time zone', () => {
    const newYork = dateFormatter('en-US', 'America/New_York');
    const tokyo = dateFormatter('de-DE', 'Asia/Tokyo');

    expect(newYork(dateParams('2024-06-15T02:00:00Z'))).toBe('06/14/2024');
    expect(tokyo(dateParams('2024-06-15T23:30:00Z'))).toBe('16.06.2024');
  });

  it('merges options over the default fields', () => {
    const fmt = dateFormatter('en-US', 'UTC', { month: 'short' });
    expect(fmt(dateParams(UTC_DATE))).toBe('Jun 15, 2024');
  });

  it('lets dateStyle replace the default fields', () => {
    const fmt = dateFormatter('en-US', 'UTC', { dateStyle: 'long' });
    expect(fmt(dateParams(UTC_DATE))).toBe('June 15, 2024');
  });

  it('takes the time zone of the options when the parameter is omitted', () => {
    const fmt = dateFormatter('de-DE', undefined, { timeZone: 'Asia/Tokyo' });
    expect(fmt(dateParams('2024-06-15T23:30:00Z'))).toBe('16.06.2024');
  });
});

describe('dateTimeFormatter', () => {
  it('separates date and time with a space in de-DE', () => {
    const fmt = dateTimeFormatter('de-DE', 'Europe/Berlin');
    expect(fmt(dateParams(UTC_ISO))).toBe('15.06.2024 12:30:45');
  });

  it('separates date and time with a space in en-US on another day', () => {
    const fmt = dateTimeFormatter('en-US', 'America/New_York');
    expect(plain(fmt(dateParams('2024-06-15T02:00:00Z')))).toBe('06/14/2024 10:00:00 PM');
  });

  it('removes an Arabic comma between date and time', () => {
    const fmt = dateTimeFormatter('ar-EG', 'UTC');
    expect(fmt(dateParams(UTC_DATE))).not.toContain('\u060c');
  });

  it('keeps the commas inside a long date', () => {
    const fmt = dateTimeFormatter('en-US', 'UTC', { dateStyle: 'long', timeStyle: 'short' });
    expect(plain(fmt(dateParams(UTC_DATE)))).toBe('June 15, 2024 at 10:30 AM');
  });
});

describe('timeFormatter', () => {
  it('formats in de-DE', () => {
    expect(timeFormatter('de-DE', 'Europe/Berlin')(dateParams(UTC_DATE))).toBe('12:30');
  });

  it('formats in en-US and another time zone', () => {
    const fmt = timeFormatter('en-US', 'Asia/Tokyo');
    expect(plain(fmt(dateParams(UTC_ISO)))).toBe('07:30 PM');
  });

  it('merges options over the default fields', () => {
    const fmt = timeFormatter('de-DE', 'UTC', { second: '2-digit' });
    expect(fmt(dateParams(UTC_DATE))).toBe('10:30:45');
  });
});

describe.each([
  ['dateFormatter', dateFormatter],
  ['dateTimeFormatter', dateTimeFormatter],
  ['timeFormatter', timeFormatter],
])('%s factory', (_name, factory) => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([null, undefined, '', 'not-a-date', new Date(Number.NaN)])(
    'returns empty string for %s',
    (value) => {
      expect(factory('de-DE', 'UTC')(dateParams(value))).toBe('');
    },
  );

  it('creates one Intl.DateTimeFormat with the locale and time zone of the browser', () => {
    const spy = vi.spyOn(Intl, 'DateTimeFormat');
    const format = factory();

    format(dateParams(UTC_DATE));
    format(dateParams(UTC_ISO));

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(undefined, expect.objectContaining({ timeZone: undefined }));
  });

  it('throws a RangeError for a malformed locale or unknown time zone', () => {
    expect(() => factory('de_DE')).toThrow(RangeError);
    expect(() => factory('de-DE', 'Foo/Bar')).toThrow(RangeError);
  });
});

describe('cetTimeFormatter', () => {
  it('formats a Date as HH:mm in CET', () => {
    expect(cetTimeFormatter(dateParams(UTC_DATE))).toBe('12:30');
  });

  it('formats an ISO string as HH:mm in CET', () => {
    expect(cetTimeFormatter(dateParams(UTC_ISO))).toBe('12:30');
  });

  it('returns empty string for null', () => {
    expect(cetTimeFormatter(dateParams(null))).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(cetTimeFormatter(dateParams(undefined))).toBe('');
  });
});
