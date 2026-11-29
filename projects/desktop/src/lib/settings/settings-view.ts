import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  type ElementRef,
  inject,
  model,
  signal,
  TemplateRef,
  viewChild,
  viewChildren,
} from '@angular/core';
import { HxField, HxInput } from '@gravionlabs/helix-ui';
import type { HxSettingItem } from './settings-model';
import { hxFilterSettings, HxSettingsRegistry } from './settings-registry';

/**
 * The content slot of `hx-settings-view`: the template renders one item of the current page. Without it the
 * view shows the label of the item and, for a `readonly` item, its value.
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

let nextViewId = 0;

/** The key of a tree node: `g:<group id>` or `p:<page id>`. */
type NodeKey = string;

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
 * The tree is one tab stop: Up, Down, Home and End move the focus, Right and Left open and close a group or
 * move between a group and its pages, Enter and Space select. Ctrl/Cmd+F focuses the search, Escape clears it.
 * A search lists the matching pages with every group open.
 */
@Component({
  selector: 'hx-settings-view',
  imports: [HxField, HxInput, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'hx-settings-view',
    '(keydown)': 'onKeydown($event)',
  },
  templateUrl: './settings-view.html',
  styleUrl: './settings-view.css',
})
export class HxSettingsView {
  private readonly registry = inject(HxSettingsRegistry);

  /** The id of the current page. */
  readonly page = model('');
  /** The ids of the collapsed groups. */
  readonly collapsed = model<readonly string[]>([]);

  protected readonly itemTemplate = contentChild(HxSettingItemTemplate);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  private readonly nodeElements = viewChildren<ElementRef<HTMLElement>>('node');

  protected readonly idPrefix = `hx-settings-view-${nextViewId++}`;
  protected readonly query = signal('');
  private readonly searching = computed(() => this.query().trim() !== '');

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

  /** The visible tree nodes in their order. */
  private readonly nodes = computed(() =>
    this.visibleGroups().flatMap((g): NodeKey[] => [
      `g:${g.id}`,
      ...(this.expanded(g.id) ? g.pages.map((p): NodeKey => `p:${p.id}`) : []),
    ]),
  );

  private readonly focusedNode = signal<NodeKey | null>(null);

  /** The one node in the tab order: the one focused last, else the current page, else its group. */
  protected readonly tabStop = computed(() => {
    const nodes = this.nodes();
    const current = this.current();
    const candidates: (NodeKey | null | undefined)[] = [
      this.focusedNode(),
      current && `p:${current.page.id}`,
      current && `g:${current.group.id}`,
    ];
    return candidates.find((key) => !!key && nodes.includes(key)) ?? nodes[0];
  });

  protected expanded(groupId: string): boolean {
    return this.searching() || !this.collapsed().includes(groupId);
  }

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected focused(key: NodeKey): void {
    this.focusedNode.set(key);
  }

  protected selectPage(id: string): void {
    this.page.set(id);
  }

  /** Opens or closes a group. During a search every group is open, so this only forgets that it was closed. */
  protected toggleGroup(id: string): void {
    const close = !this.searching() && this.expanded(id);
    if (close) this.collapsed.update((ids) => [...ids, id]);
    else if (this.collapsed().includes(id)) {
      this.collapsed.update((ids) => ids.filter((other) => other !== id));
    }
  }

  /** Ctrl/Cmd+F anywhere in the view moves to the search field. */
  protected onKeydown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    if (event.key.toLowerCase() !== 'f') return;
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

  protected onTreeKeydown(event: KeyboardEvent, key: NodeKey): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const nodes = this.nodes();
    const at = nodes.indexOf(key);
    const isGroup = key.startsWith('g:');
    const id = key.slice(2);
    switch (event.key) {
      case 'ArrowDown':
        this.focusNode(nodes[at + 1] ?? key);
        break;
      case 'ArrowUp':
        this.focusNode(nodes[at - 1] ?? key);
        break;
      case 'Home':
        this.focusNode(nodes[0]);
        break;
      case 'End':
        this.focusNode(nodes[nodes.length - 1]);
        break;
      case 'ArrowRight':
        if (!isGroup) return;
        if (!this.expanded(id)) this.toggleGroup(id);
        else if (nodes[at + 1]?.startsWith('p:')) this.focusNode(nodes[at + 1]);
        break;
      case 'ArrowLeft':
        if (!isGroup) {
          // the group of a page is the closest group node above it
          const group = nodes
            .slice(0, at)
            .reverse()
            .find((node) => node.startsWith('g:'));
          if (group) this.focusNode(group);
        } else if (this.expanded(id) && !this.searching()) this.toggleGroup(id);
        break;
      case 'Enter':
      case ' ':
        if (isGroup) this.toggleGroup(id);
        else this.selectPage(id);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private focusNode(key: NodeKey): void {
    this.focusedNode.set(key);
    this.nodeElements()
      .find((node) => node.nativeElement.dataset['node'] === key)
      ?.nativeElement.focus();
  }
}
