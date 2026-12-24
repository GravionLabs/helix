import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { HxBreadcrumb, type HxBreadcrumbItem } from '../breadcrumb/breadcrumb';

/**
 * The header of a page: an optional breadcrumb, the title (an `h1` by default) with a subtitle, and the page's
 * actions on the end edge. The actions are projected and wrap under the title on narrow screens.
 *
 * ```html
 * <hx-page-header title="Invoices" subtitle="Open and paid invoices" [breadcrumb]="crumbs">
 *   <button hxPageActions hx-button type="button">New invoice</button>
 * </hx-page-header>
 * ```
 *
 * The selector `helix-page-header` and the slot `helixPageActions` work as well, until `helix-shell` is gone
 * (ADR 0041).
 */
@Component({
  selector: 'hx-page-header, helix-page-header',
  imports: [HxBreadcrumb],
  templateUrl: './page-header.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-page-header' },
})
export class HxPageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  /** The trail above the title; the current page is its last item. */
  readonly breadcrumb = input<readonly HxBreadcrumbItem[]>();
  /** The first item of the breadcrumb (usually a home icon). */
  readonly home = input<HxBreadcrumbItem>();
  /** The heading element of the title (1–6). */
  readonly headingLevel = input(1, { transform: numberAttribute });
}
