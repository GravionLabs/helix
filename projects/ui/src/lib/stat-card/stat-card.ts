import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';
import { HxCard } from '../card/card';

export type HxStatSeverity = 'primary' | 'info' | 'success' | 'warn' | 'danger' | 'secondary';

/**
 * A dashboard figure: a label, the value, an icon in a tinted box, and a trend ("+12 % since last month") whose
 * direction is shown by an arrow and read out as "up", "down" or "flat". The colour of the trend follows the direction
 * unless `trendSeverity` says whether the change is good or bad.
 *
 * ```html
 * <hx-stat-card label="Orders" [value]="152" icon="pi pi-shopping-cart" [trend]="24" trendUnit="" trendLabel="new since last visit" />
 * <hx-stat-card label="Revenue" [value]="2100" [format]="{ style: 'currency', currency: 'EUR' }" [trend]="-3.2" trendLabel="since last week" severity="warn" />
 * ```
 *
 * `icon` is a class of the application's icon font; the trend arrows are inline SVG. The selector
 * `helix-stat-card` works as well, until `helix-shell` is gone (ADR 0041).
 */
@Component({
  selector: 'hx-stat-card, helix-stat-card',
  imports: [HxCard],
  templateUrl: './stat-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-stat-card', '[class]': "'hx-stat-card-' + severity()" },
})
export class HxStatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  /** Formats a numeric value with `Intl.NumberFormat`. */
  readonly format = input<Intl.NumberFormatOptions>();
  readonly locale = input<string>();
  /** Icon classes (`pi pi-users`). */
  readonly icon = input<string>();
  /** The colour of the icon box; `secondary` is neutral. */
  readonly severity = input<HxStatSeverity>('primary');
  /** The change: positive is up, negative is down, 0 is flat. */
  readonly trend = input<number | undefined, unknown>(undefined, {
    transform: (v) => (v === null || v === undefined || v === '' ? undefined : numberAttribute(v)),
  });
  /** The judgment on the change: it alone colours the trend; `secondary` is neutral. Unset, the direction does. */
  readonly trendSeverity = input<'success' | 'warn' | 'danger' | 'secondary'>();
  /** Appended to the trend figure. */
  readonly trendUnit = input('%');
  /** The text after the trend ("since last month"). */
  readonly trendLabel = input<string>();
  /** Fraction digits of the trend. */
  readonly trendDigits = input(1, { transform: numberAttribute });

  protected readonly formattedValue = computed(() => {
    const value = this.value();
    if (typeof value !== 'number') return value;
    return new Intl.NumberFormat(this.locale(), this.format()).format(value);
  });

  protected readonly direction = computed<'up' | 'down' | 'flat' | null>(() => {
    const trend = this.trend();
    if (trend === undefined || Number.isNaN(trend)) return null;
    return trend > 0 ? 'up' : trend < 0 ? 'down' : 'flat';
  });

  protected readonly trendText = computed(() => {
    const trend = this.trend();
    if (trend === undefined || Number.isNaN(trend)) return '';
    const digits = Math.min(Math.max(Math.round(this.trendDigits()), 0), 20);
    const figure = new Intl.NumberFormat(this.locale(), {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
      signDisplay: 'exceptZero',
    }).format(trend);
    return `${figure}${this.trendUnit()}`;
  });
}
