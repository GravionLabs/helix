import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { hxFuzzyRank, type HxTextRange } from '../fuzzy/fuzzy';
import { nextId } from '../internal/ids';
import { HxKbd } from '../kbd/kbd';

/** One row of an `hx-quick-pick`. */
export interface HxQuickPickItem<T = unknown> {
  /** Unique within the list. */
  readonly id: string;
  readonly label: string;
  /** A second, muted text after the label. */
  readonly detail?: string;
  /** The heading of the group; a heading is drawn before each run of consecutive items with the same group. */
  readonly group?: string;
  /** CSS classes of an icon in front of the label. */
  readonly icon?: string;
  /** Key caps at the end of the row, shown with `hx-kbd`. */
  readonly keys?: readonly string[];
  /** A short text at the end of the row. */
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly value?: T;
  /** Ranges of `label` to highlight, for `[filter]="false"` when the app ranks itself. */
  readonly ranges?: readonly HxTextRange[];
}

interface Segment {
  readonly text: string;
  readonly mark: boolean;
}

interface Row {
  readonly item: HxQuickPickItem;
  readonly index: number;
  readonly id: string;
  readonly segments: readonly Segment[];
}

interface Section {
  readonly heading: string | undefined;
  readonly headingId: string;
  readonly rows: readonly Row[];
}

const PAGE = 8;

function segmentsOf(label: string, ranges: readonly HxTextRange[]): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const r of [...ranges].sort((a, b) => a.start - b.start)) {
    const start = Math.max(at, Math.min(r.start, label.length));
    const end = Math.min(r.end, label.length);
    if (end <= start) continue;
    if (start > at) out.push({ text: label.slice(at, start), mark: false });
    out.push({ text: label.slice(start, end), mark: true });
    at = end;
  }
  if (at < label.length || out.length === 0) out.push({ text: label.slice(at), mark: false });
  return out;
}

/**
 * A pick list with a search field, rendered inline (put it into an `hx-dialog`, an `hx-popover` or a panel). The user
 * types, the list narrows with the match highlighted, the arrows move, Enter picks. The focus stays in the field.
 *
 * ```html
 * <hx-quick-pick [items]="commands" placeholder="Type a command" (picked)="run($event)" />
 * ```
 *
 * With `filter` (default) the component ranks `items` with `hxFuzzyRank` on `label`; without it shows `items` as given
 * (with their own `ranges`) and only updates `query`, for a source the app searches itself. Escape is left to the host.
 *
 * The field is a `combobox` with `aria-activedescendant`, the list a `listbox` of `option`s, groups are `group`s
 * named by their heading; a polite live region says the number of results or the empty message.
 */
@Component({
  selector: 'hx-quick-pick',
  imports: [HxKbd, NgTemplateOutlet],
  templateUrl: './quick-pick.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-quick-pick' },
})
export class HxQuickPick {
  readonly items = input<readonly HxQuickPickItem[]>([]);
  /** Rank `items` by `label` while typing; `false` shows them as given. */
  readonly filter = input(true);
  readonly placeholder = input('');
  readonly ariaLabel = input<string>();
  readonly emptyMessage = input('No results');
  /** The text of the live region for a number of results above 0; a function, so an app can translate its plural. */
  readonly resultsLabel = input<(count: number) => string>(
    (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
  );
  /** A CSS length: the maximum height of the list. */
  readonly scrollHeight = input<string>();
  /** The text of the field. */
  readonly query = model('');
  /** The `id` of the highlighted item. */
  readonly active = model<string | undefined>(undefined);
  /** The item chosen with Enter or a click. */
  readonly picked = output<HxQuickPickItem>();

  private readonly baseId = nextId('hx-quick-pick');
  protected readonly listId = `${this.baseId}-list`;
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private lastQuery: string | undefined;

  private readonly ranked = computed(() => {
    const items = this.items();
    const query = this.query();
    if (!this.filter()) {
      return items.map((item) => ({ item, ranges: item.ranges ?? [] }));
    }
    if (query.trim() === '') return items.map((item) => ({ item, ranges: [] }));
    return hxFuzzyRank(items, query, (i) => i.label).map(({ item, ranges }) => ({ item, ranges }));
  });

  protected readonly sections = computed<Section[]>(() => {
    const ungrouped = this.filter() && this.query().trim() !== '';
    const sections: { heading: string | undefined; rows: Row[] }[] = [];
    this.ranked().forEach(({ item, ranges }, index) => {
      const row: Row = {
        item,
        index,
        id: `${this.baseId}-o${index}`,
        segments: segmentsOf(item.label, ranges),
      };
      const heading = ungrouped ? undefined : item.group;
      const last = sections.at(-1);
      if (last && last.heading === heading) last.rows.push(row);
      else sections.push({ heading, rows: [row] });
    });
    return sections.map((s, i) => ({
      ...s,
      headingId: `${this.baseId}-h${i}`,
    }));
  });

  private readonly rows = computed(() => this.sections().flatMap((s) => s.rows));

  protected readonly activeRow = computed(() => {
    const rows = this.rows();
    const id = this.active();
    return rows.find((r) => r.item.id === id) ?? rows.find((r) => !r.item.disabled);
  });

  protected readonly status = computed(() => {
    const n = this.rows().length;
    return n === 0 ? this.emptyMessage() : this.resultsLabel()(n);
  });

  constructor() {
    // a new query, or items that no longer hold the highlighted row, highlight the first row
    effect(() => {
      const query = this.query();
      const rows = this.rows();
      untracked(() => {
        // the first run keeps an `active` the host bound up front
        const changed = this.lastQuery !== undefined && query !== this.lastQuery;
        this.lastQuery = query;
        const current = this.active();
        const kept = current !== undefined && rows.some((r) => r.item.id === current);
        if (changed || !kept) {
          const first = rows.find((r) => !r.item.disabled);
          if (first?.item.id !== current) this.active.set(first?.item.id);
        }
      });
    });
    // the highlighted row stays visible
    effect(() => {
      const row = this.activeRow();
      if (!row) return;
      const el = this.host.nativeElement.querySelector<HTMLElement>(`[id="${row.id}"]`);
      if (typeof el?.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
    });
  }

  /** Focuses the field. */
  focus(): void {
    this.input().nativeElement.focus();
  }

  /** Moves the highlight by `delta` enabled rows, wrapping around the ends. */
  move(delta: number): void {
    this.step(delta, true);
  }

  private step(delta: number, wrap: boolean): void {
    const rows = this.rows();
    const enabled = rows.filter((r) => !r.item.disabled);
    if (enabled.length === 0 || delta === 0) return;
    const at = enabled.findIndex((r) => r.item.id === this.active());
    let next: number;
    if (at < 0) next = delta > 0 ? 0 : enabled.length - 1;
    else if (wrap) next = (((at + delta) % enabled.length) + enabled.length) % enabled.length;
    else next = Math.min(enabled.length - 1, Math.max(0, at + delta));
    this.active.set(enabled[next].item.id);
  }

  private jump(end: boolean): void {
    const enabled = this.rows().filter((r) => !r.item.disabled);
    const target = end ? enabled.at(-1) : enabled[0];
    if (target) this.active.set(target.item.id);
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const ctrl = event.ctrlKey || event.metaKey;
    switch (event.key) {
      case 'ArrowDown':
        this.step(1, true);
        break;
      case 'ArrowUp':
        this.step(-1, true);
        break;
      case 'PageDown':
        this.step(PAGE, false);
        break;
      case 'PageUp':
        this.step(-PAGE, false);
        break;
      case 'Home':
        if (!ctrl) return;
        this.jump(false);
        break;
      case 'End':
        if (!ctrl) return;
        this.jump(true);
        break;
      case 'Enter': {
        const row = this.activeRow();
        if (row && !row.item.disabled) this.picked.emit(row.item);
        break;
      }
      default:
        return;
    }
    event.preventDefault();
  }

  protected pick(row: Row): void {
    if (row.item.disabled) return;
    this.active.set(row.item.id);
    this.picked.emit(row.item);
    this.focus();
  }
}
