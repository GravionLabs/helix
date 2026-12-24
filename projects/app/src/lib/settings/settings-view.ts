import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  type ElementRef,
  inject,
  input,
  model,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {
  HxField,
  HxInput,
  HxTree,
  type HxTreeNode,
  HxTreeNodeTemplate,
  type HxTreeSelection,
  hxShortcut,
  HxListRow,
} from '@gravionlabs/helix-ui';
import { HxGroupedGroup, HxGroupedHeader, HxGroupedList, HxGroupedRow } from '../list/grouped-list';
import { searchText, searchWords } from './settings-match';
import type { HxSettingItem, HxSettingsSection } from './settings-model';
import { hxFilterSettings, HxSettingsRegistry } from './settings-registry';
import { HxSettingsSectionView } from './settings-section';

/**
 * The content slot of `hx-settings-view`: the template renders one item of the current page. Without it the
 * view renders each item as an `hx-field` row with the control of its kind.
 *
 * ```html
 * <hx-settings-view [(page)]="page">
 *   <ng-template hxSettingItem let-item>{{ item.label }}</ng-template>
 * </hx-settings-view>
 * ```
 */
@Directive({ selector: 'ng-template[hxSettingItem]' })
export class HxSettingItemTemplate {
  readonly template = inject<TemplateRef<{ $implicit: HxSettingItem }>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: HxSettingItemTemplate,
    _context: unknown,
  ): _context is { $implicit: HxSettingItem } {
    return true;
  }
}

const NO_HITS: ReadonlySet<string> = new Set();

let nextViewId = 0;

/**
 * The frame of the settings (ADR 0014): a search field and the tree of groups and pages beside the current
 * page with its breadcrumb. It shows what `HxSettingsRegistry` holds; groups without pages are not listed.
 * The app decides where it appears, and persists the two models: `page` (set it to open a deep link; a retired
 * or unknown id is resolved by the registry) and `collapsed` (the ids of the closed groups).
 *
 * ```html
 * <hx-settings-view [(page)]="pageId" [(collapsed)]="closedGroups" />
 * ```
 *
 * With `narrow`, for a phone, one column is shown at a time: the list (search and pages) while `page` is `''`,
 * else the page over the full width. The app sets `narrow`, and its back button sets `page` to `''`. The list is
 * an `hx-grouped-list` (ADR 0038) with one group per settings group, or one group with the matches of a search;
 * `collapsed` does not apply to it.
 *
 * ```html
 * <hx-settings-view [narrow]="mobile()" [(page)]="pageId" />
 * ```
 *
 * The tree of the wide view is an `hx-tree`, so it has its keyboard support; Enter, Space or a click on a group opens or closes
 * it. Ctrl+F (Command+F on Apple) focuses the search, Escape clears it. A search lists the matching pages with
 * every group open, highlights the matching rows of the current page and leaves `collapsed` as it is.
 *
 * Each item is an `hx-field` row with the label, the description and the control of its kind. A change calls
 * `set` (a text field on change or blur). A section with a `form` has a Save button, enabled while `dirty()`;
 * there `set` only stages the value; what `set` throws is shown at the row of the item, what `save` throws at
 * the section, and after a refused `save` the first row with an error gets the focus. Outside a form, what
 * `set` throws goes to the `ErrorHandler`.
 *
 * An item's `error()` is shown at its row, its `disabledReason()` while it is disabled.
 */
@Component({
  selector: 'hx-settings-view',
  imports: [
    HxField,
    HxGroupedGroup,
    HxGroupedHeader,
    HxGroupedList,
    HxGroupedRow,
    HxInput,
    HxListRow,
    HxSettingsSectionView,
    HxTree,
    HxTreeNodeTemplate,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'hx-settings-view',
    '[class.hx-settings-view-narrow]': 'narrow()',
    '(keydown)': 'onKeydown($event)',
  },
  templateUrl: './settings-view.html',
  styleUrl: './settings-view.css',
})
export class HxSettingsView {
  private readonly registry = inject(HxSettingsRegistry);
  private readonly searchShortcut = hxShortcut('Mod+F');

  /** The id of the current page; with `narrow`, `''` shows the list of pages. */
  readonly page = model('');
  /** Shows the list of pages or one page, never both. */
  readonly narrow = input(false);
  /** The ids of the collapsed groups. */
  readonly collapsed = model<readonly string[]>([]);

  protected readonly itemTemplate = contentChild(HxSettingItemTemplate);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  private readonly tree = viewChild(HxTree);

  protected readonly idPrefix = `hx-settings-view-${nextViewId++}`;
  protected readonly query = signal('');

  protected readonly visibleGroups = computed(() =>
    hxFilterSettings(this.registry.groups(), this.query()).filter((g) => g.pages.length > 0),
  );

  /** The page shown, with its group; `undefined` while no page is registered. */
  protected readonly current = computed(() => {
    const page = this.registry.resolve(this.page());
    const group = this.registry.groups().find((g) => g.id === page?.group);
    return page && group ? { page, group } : undefined;
  });

  protected readonly sections = computed(() => this.current()?.page.sections() ?? []);

  /** The groups as tree nodes with their pages as leaves; the keys are `g:<group id>` and `p:<page id>`. */
  protected readonly nodes = computed(() =>
    this.visibleGroups().map((group): HxTreeNode => ({
      key: `g:${group.id}`,
      label: group.title,
      leaf: false,
      children: group.pages.map((page) => ({ key: `p:${page.id}`, label: page.title })),
    })),
  );

  /** The pages a search found, for the one group of the narrow list. */
  protected readonly matches = computed(() => this.visibleGroups().flatMap((group) => group.pages));

  protected readonly searching = computed(() => this.query().trim() !== '');

  /** Narrow, with a page chosen: the page replaces the list. */
  protected readonly pageOnly = computed(
    () => this.narrow() && this.page() !== '' && this.current() !== undefined,
  );

  /** The tree key of the current page. */
  protected readonly selection = computed(() => {
    const current = this.current();
    return current ? `p:${current.page.id}` : null;
  });

  constructor() {
    // the tree keeps its own expanded state: bring it in line with `collapsed`, or open all during a search
    afterRenderEffect(() => {
      const tree = this.tree();
      const nodes = this.nodes();
      const collapsed = this.collapsed();
      const searching = this.searching();
      if (!tree) return;
      untracked(() => {
        for (const { key } of nodes) {
          if (searching || !collapsed.includes(key.slice(2))) tree.expand(key);
          else tree.collapse(key);
        }
      });
    });
  }

  /**
   * The ids of the items of a section to highlight during a search: every word is in the titles around the
   * item or in its own texts, and at least one is in its own texts, so a matching title alone marks no row.
   */
  protected hits(group: string, page: string, section: HxSettingsSection): ReadonlySet<string> {
    const words = searchWords(this.query());
    if (words.length === 0) return NO_HITS;
    const around = searchText([group, page, section.title]);
    const matching = section.items.filter((item) => {
      const own = searchText([item.label, item.description, ...(item.keywords ?? [])]);
      return (
        words.some((word) => own.includes(word)) &&
        words.every((word) => own.includes(word) || around.includes(word))
      );
    });
    return new Set(matching.map((item) => item.id));
  }

  protected sectionKey(section: HxSettingsSection): string {
    return `${this.current()?.page.id}/${section.id}`;
  }

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  /** A page becomes the current one; a group opens or closes, and the current page stays selected. */
  protected onSelect(tree: HxTree, selection: HxTreeSelection): void {
    const current = this.selection();
    if (selection === current) return;
    if (typeof selection === 'string') {
      if (selection.startsWith('p:')) {
        this.page.set(selection.slice(2));
        return;
      }
      if (!this.searching()) tree.toggle(selection);
    }
    tree.selection.set(current);
  }

  protected groupOpened(key: string): void {
    const id = key.slice(2);
    if (this.searching() || !this.collapsed().includes(id)) return;
    this.collapsed.update((ids) => ids.filter((other) => other !== id));
  }

  /** During a search every group stays open. */
  protected groupClosed(tree: HxTree, key: string): void {
    const id = key.slice(2);
    if (this.searching()) tree.expand(key);
    else if (!this.collapsed().includes(id)) this.collapsed.update((ids) => [...ids, id]);
  }

  /** Ctrl+F (Command+F on Apple) anywhere in the view moves to the search field. */
  protected onKeydown(event: KeyboardEvent): void {
    // without the list there is no search field to move to
    if (this.pageOnly() || !this.searchShortcut.matches(event)) return;
    event.preventDefault();
    const search = this.search().nativeElement;
    search.focus();
    search.select();
  }

  /** Escape in the search field clears it. */
  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || this.query() === '') return;
    event.preventDefault();
    event.stopPropagation();
    this.query.set('');
  }
}
