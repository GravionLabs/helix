import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** The tone of the whole bar: `neutral` lies flat on the frame, every other tone is a filled strip. */
export type HxStatusBarTone = 'neutral' | 'staging' | 'production' | 'success' | 'danger';

/**
 * The bottom bar of a desktop app or a web app: a start group at the left and an end group at the right.
 *
 * ```html
 * <hx-status-bar>
 *   <hx-status-item slot="start">Ready</hx-status-item>
 *   <hx-status-version slot="end" version="1.4.0" channel="RC" />
 * </hx-status-bar>
 * ```
 *
 * A conditional group of items needs one root node that carries the slot, because content projection
 * selects by attribute and an `@if` with several root nodes projects nothing (NG8011):
 *
 * ```html
 * @if (active()) {
 *   <ng-container ngProjectAs="[slot=end]">
 *     <hx-status-item>Input</hx-status-item>
 *     <hx-status-item>119×46</hx-status-item>
 *   </ng-container>
 * }
 * ```
 *
 * `tone` fills the bar with the color of an environment (`staging`, `production`) or a state (`success`,
 * `danger`). A web app names itself, its environment, a note and its versions with items:
 *
 * ```html
 * <hx-status-bar tone="staging">
 *   <hx-status-item slot="start">Orders</hx-status-item>
 *   <hx-environment-badge slot="start" environment="staging" />
 *   <hx-status-item slot="start">Data is reset every night</hx-status-item>
 *   <hx-status-version slot="end" label="API" version="3.0.1" />
 * </hx-status-bar>
 * ```
 *
 * Project items with `slot="start"` or `slot="end"`. The bar has no role of its own: only an item that
 * announces a change sets `role="status"` (see `HxStatusItem`).
 */
@Component({
  selector: 'hx-status-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-status-bar', '[class]': 'toneClasses()' },
  templateUrl: './status-bar.html',
})
export class HxStatusBar {
  readonly tone = input<HxStatusBarTone>('neutral');

  protected readonly toneClasses = computed(() => {
    const tone = this.tone();
    return tone === 'neutral' ? '' : `hx-status-bar-tinted hx-status-bar-${tone}`;
  });
}
