import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';

export type HxEmptyStateSize = 'small' | 'medium';

/**
 * The state of a list, table or page that has nothing to show: an icon, a title, a sentence that says what to do,
 * and projected actions (a button, a link).
 *
 * ```html
 * <hx-empty-state icon="pi pi-inbox" title="No invoices yet" description="Invoices you create appear here.">
 *   <button hx-button type="button">New invoice</button>
 * </hx-empty-state>
 * ```
 *
 * `small` fits inside a table or a card, `medium` (default) is the page-level state. The selector
 * `helix-empty-state` works as well, until `helix-shell` is gone (ADR 0041).
 */
@Component({
  selector: 'hx-empty-state, helix-empty-state',
  templateUrl: './empty-state.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-empty-state', '[class.hx-empty-state-small]': "size() === 'small'" },
})
export class HxEmptyState {
  readonly title = input.required<string>();
  readonly description = input<string>();
  /** Icon classes (`pi pi-inbox`). */
  readonly icon = input<string>();
  readonly size = input<HxEmptyStateSize>('medium');
  /** The heading element of the title (2–6). */
  readonly headingLevel = input(3, { transform: numberAttribute });
}
