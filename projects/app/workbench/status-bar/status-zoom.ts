import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  input,
  model,
} from '@angular/core';
import { HxZoom } from '@gravionlabs/helix-app';

/**
 * Zoom out, the level in percent (a click resets to `reset`), zoom in.
 *
 * ```html
 * <hx-status-zoom slot="end" [(value)]="zoom" [min]="50" [max]="200" />
 * <hx-status-zoom slot="end" bound />
 * ```
 *
 * `value` is a percentage and changes in steps of `step`, kept between `min` and `max`. With `bound` the
 * component shows and changes `HxZoom` (provide it with `provideHxZoom()`) and takes the limits from it.
 */
@Component({
  selector: 'hx-status-zoom',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-status-zoom' },
  templateUrl: './status-zoom.html',
})
export class HxStatusZoom {
  /** Show and change the `HxZoom` service instead of `value`; `min`, `max`, `step` and `reset` come from it. */
  readonly bound = input(false, { transform: booleanAttribute });
  /** The zoom level in percent. */
  readonly value = model(100);
  readonly min = input(50);
  readonly max = input(200);
  readonly step = input(10);
  /** The level a click on the percentage resets to. */
  readonly reset = input(100);

  private readonly injector = inject(Injector);
  private zoom: HxZoom | null = null;

  protected readonly level = computed(() => (this.bound() ? this.service().value() : this.value()));
  protected readonly lowest = computed(() => (this.bound() ? this.service().min : this.min()));
  protected readonly highest = computed(() => (this.bound() ? this.service().max : this.max()));

  protected change(delta: number): void {
    if (this.bound()) this.service().set(this.service().value() + delta);
    else this.set(this.value() + delta);
  }

  protected resetLevel(): void {
    if (this.bound()) this.service().reset();
    else this.set(this.reset());
  }

  protected stepSize(): number {
    return this.bound() ? this.service().step : this.step();
  }

  protected set(next: number): void {
    const clamped = Math.min(this.max(), Math.max(this.min(), next));
    if (clamped !== this.value()) this.value.set(clamped);
  }

  private service(): HxZoom {
    return (this.zoom ??= this.injector.get(HxZoom));
  }
}
