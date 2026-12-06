import { computed, Injectable, signal, untracked, type WritableSignal } from '@angular/core';
import type {
  HxSettingsGroup,
  HxSettingsGroupWithPages,
  HxSettingsPage,
  HxSettingsSection,
} from './settings-model';
import { searchText, searchWords } from './settings-match';

/** The id of the shared group "Appearance & Behavior", listed first. */
export const HX_SETTINGS_GROUP_APPEARANCE = 'appearance-behavior';

/** The id of the shared group "General", listed last. */
export const HX_SETTINGS_GROUP_GENERAL = 'general';

const DEFAULT_ORDER = 100;

const SHARED_GROUPS: readonly HxSettingsGroup[] = [
  { id: HX_SETTINGS_GROUP_APPEARANCE, title: 'Appearance & Behavior', order: 0 },
  { id: HX_SETTINGS_GROUP_GENERAL, title: 'General', order: 1000 },
];

/**
 * The settings of the app (ADR 0014). The shared groups are registered from the start; apps and features
 * register their own groups and pages.
 */
@Injectable({ providedIn: 'root' })
export class HxSettingsRegistry {
  private readonly registeredGroups = signal<readonly HxSettingsGroup[]>(SHARED_GROUPS);
  private readonly registeredPages = signal<readonly HxSettingsPage[]>([]);
  private readonly retired = signal<ReadonlyMap<string, string>>(new Map());

  /** Every group with its pages, each sorted by order, then title. */
  readonly groups = computed<readonly HxSettingsGroupWithPages[]>(() => {
    const pages = [...this.registeredPages()].sort(compareEntries);
    return [...this.registeredGroups()]
      .sort(compareEntries)
      .map((group) => ({ ...group, pages: pages.filter((page) => page.group === group.id) }));
  });

  /**
   * Registers a group, replacing one with the same id; its pages stay. Returns a function that removes this
   * registration. The pages of a removed group are not listed until the group is registered again.
   */
  registerGroup(group: HxSettingsGroup): () => void {
    return register(this.registeredGroups, group);
  }

  /**
   * Registers a page, replacing one with the same id. Returns a function that removes this registration.
   * Throws when the group of the page is not registered.
   */
  registerPage(page: HxSettingsPage): () => void {
    // Untracked: a registration from inside an effect must not depend on what it writes.
    if (!untracked(this.registeredGroups).some((group) => group.id === page.group)) {
      throw new Error(
        `HxSettingsRegistry: page "${page.id}" names the unregistered group "${page.group}".`,
      );
    }
    return register(this.registeredPages, page);
  }

  /** Maps a retired page id to its replacement, so a persisted id or an old deep link still opens a page. */
  retire(oldId: string, newId: string): void {
    this.retired.update((map) => new Map(map).set(oldId, newId));
  }

  /**
   * The page to show for `pageId`: retired ids are followed; an unknown id gives the first listed page.
   * `undefined` only while no page is registered.
   */
  resolve(pageId: string): HxSettingsPage | undefined {
    const retired = this.retired();
    const seen = new Set<string>();
    let id = pageId;
    while (retired.has(id) && !seen.has(id)) {
      seen.add(id);
      id = retired.get(id)!;
    }
    const pages = this.groups().flatMap((group) => group.pages);
    return pages.find((page) => page.id === id) ?? pages[0];
  }
}

/**
 * The groups, pages, sections and items that match `query`. Every word has to appear, ignoring case, in the
 * group title, page title, section title, item label, description or keywords. A page whose title matches
 * keeps all its items. An empty query keeps everything.
 */
export function hxFilterSettings(
  groups: readonly HxSettingsGroupWithPages[],
  query: string,
): readonly HxSettingsGroupWithPages[] {
  const words = searchWords(query);
  if (words.length === 0) return groups;

  const matches = (...texts: readonly (string | undefined)[]): boolean => {
    const haystack = searchText(texts);
    return words.every((word) => haystack.includes(word));
  };

  return groups.flatMap((group) => {
    const pages = group.pages.flatMap((page): HxSettingsPage[] => {
      if (matches(page.title)) return [page];
      const sections = page.sections().flatMap((section): HxSettingsSection[] => {
        const items = section.items.filter((item) =>
          matches(
            group.title,
            page.title,
            section.title,
            item.label,
            item.description,
            ...(item.keywords ?? []),
          ),
        );
        return items.length ? [{ ...section, items }] : [];
      });
      return sections.length ? [{ ...page, sections: () => sections }] : [];
    });
    return pages.length ? [{ ...group, pages }] : [];
  });
}

interface Entry {
  readonly id: string;
  readonly title: string;
  readonly order?: number;
}

function compareEntries(a: Entry, b: Entry): number {
  return (a.order ?? DEFAULT_ORDER) - (b.order ?? DEFAULT_ORDER) || a.title.localeCompare(b.title);
}

function register<T extends Entry>(list: WritableSignal<readonly T[]>, entry: T): () => void {
  list.update((entries) => [...entries.filter((e) => e.id !== entry.id), entry]);
  // By identity: a stale unregister function does not remove the entry that replaced this one.
  return () => list.update((entries) => entries.filter((e) => e !== entry));
}
