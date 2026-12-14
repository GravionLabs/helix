import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  contentChild,
  Directive,
  HostAttributeToken,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { HxList } from '@gravionlabs/helix-ui';

let nextId = 0;

/** The id the app gave the element, else a new one, so a row or group can point to it. */
function hostId(): string {
  return inject(new HostAttributeToken('id'), { optional: true }) ?? `hx-grouped-${nextId++}`;
}

/**
 * A list of rows in labelled groups, for the phone (ADR 0038): menus and the narrow settings. It is an `hx-list`,
 * so it is one tab stop, Arrow Up and Down move across all groups, and the rows are native buttons or links.
 * Give it an accessible name, and import the directives of the parts you use.
 *
 * ```html
 * <hx-grouped-list aria-label="Menu">
 *   <section hxGroupedGroup>
 *     <h2 hxGroupedHeader>Account</h2>
 *     <button hx-list-row type="button" hxGroupedRow>
 *       <span hxGroupedIcon>…svg…</span>
 *       Profile
 *       <span hxGroupedValue>Jane</span>
 *     </button>
 *     <a hx-list-row routerLink="/billing" hxGroupedRow [chevron]="false">Billing</a>
 *     <p hxGroupedFooter>Shown on every device.</p>
 *   </section>
 * </hx-grouped-list>
 * ```
 */
@Component({
  selector: 'hx-grouped-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // the groups and rows are the app's elements, so the styles cannot be scoped to this view
  encapsulation: ViewEncapsulation.None,
  hostDirectives: [HxList],
  host: {
    class: 'hx-grouped-list',
    '[class.hx-grouped-list-inset]': 'inset()',
  },
  templateUrl: './grouped-list.html',
  styleUrl: './grouped-list.css',
})
export class HxGroupedList {
  /** The groups sit in rounded cards away from the edges; `false` makes them full width. */
  readonly inset = input(true, { transform: booleanAttribute });
}

/** The heading of an `[hxGroupedGroup]`; it names the group. */
@Directive({
  selector: '[hxGroupedHeader]',
  host: { class: 'hx-grouped-header', '[id]': 'id' },
})
export class HxGroupedHeader {
  readonly id = hostId();
}

/** The note under an `[hxGroupedGroup]`; it describes the group. */
@Directive({
  selector: '[hxGroupedFooter]',
  host: { class: 'hx-grouped-footer', '[id]': 'id' },
})
export class HxGroupedFooter {
  readonly id = hostId();
}

/**
 * A group of rows of an `hx-grouped-list`, labelled by its `[hxGroupedHeader]` and described by its
 * `[hxGroupedFooter]`. A group without a header needs an `aria-label`.
 */
@Directive({
  selector: '[hxGroupedGroup]',
  host: {
    class: 'hx-grouped-group',
    role: 'group',
    '[attr.aria-labelledby]': 'header()?.id ?? labelledby',
    '[attr.aria-describedby]': 'footer()?.id ?? describedby',
  },
})
export class HxGroupedGroup {
  protected readonly header = contentChild(HxGroupedHeader);
  protected readonly footer = contentChild(HxGroupedFooter);
  protected readonly labelledby = inject(new HostAttributeToken('aria-labelledby'), {
    optional: true,
  });
  protected readonly describedby = inject(new HostAttributeToken('aria-describedby'), {
    optional: true,
  });
}

/** The icon at the start of an `[hxGroupedRow]`, decorative. */
@Directive({
  selector: '[hxGroupedIcon]',
  host: { class: 'hx-grouped-icon', 'aria-hidden': 'true' },
})
export class HxGroupedIcon {}

/** The value at the end of an `[hxGroupedRow]`; it describes the row. */
@Directive({
  selector: '[hxGroupedValue]',
  // hidden from the name of the row, which would else repeat it: the row reads it as its description
  host: { class: 'hx-grouped-value', 'aria-hidden': 'true', '[id]': 'id' },
})
export class HxGroupedValue {
  readonly id = hostId();
}

/**
 * A row of an `hx-grouped-list`, on a `button[hx-list-row]` or `a[hx-list-row]`, which give the selected,
 * current and disabled state. The content is the label, with an optional `[hxGroupedIcon]` before it and an
 * `[hxGroupedValue]` after it.
 */
@Directive({
  selector: 'button[hxGroupedRow], a[hxGroupedRow]',
  host: {
    class: 'hx-grouped-row',
    '[class.hx-grouped-row-chevron]': 'chevron()',
    '[attr.aria-describedby]': 'value()?.id ?? describedby',
  },
})
export class HxGroupedRow {
  /** A chevron at the end of the row; `false` for a plain action or a toggle. */
  readonly chevron = input(true, { transform: booleanAttribute });

  protected readonly value = contentChild(HxGroupedValue);
  protected readonly describedby = inject(new HostAttributeToken('aria-describedby'), {
    optional: true,
  });
}
