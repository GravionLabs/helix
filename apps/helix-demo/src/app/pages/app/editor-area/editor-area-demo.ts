import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import {
  type HxEditorState,
  HxEditorArea,
  HxEditorEmptyTemplate,
  HxEditorTabs,
  HxEditorTabTemplate,
} from '@gravionlabs/helix-app';
import { HxButton } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** The key under which the page keeps `HxEditorTabs.state`. */
export const EDITOR_AREA_STORAGE_KEY = 'helix-demo.editor-area';

/** The items of the list: an item is a tab id. */
const ITEMS = [
  { id: 'readme.md', icon: 'pi pi-file' },
  { id: 'app.ts', icon: 'pi pi-code' },
  { id: 'app.html', icon: 'pi pi-code' },
  { id: 'styles.css', icon: 'pi pi-palette' },
  { id: 'package.json', icon: 'pi pi-box' },
] as const;

/** The state of one empty group, which `HxEditorTabs` starts with. */
const EMPTY_STATE: HxEditorState = {
  version: 1,
  groups: [{ id: 1, tabs: [], activeId: null }],
  layout: { kind: 'group', id: 1 },
  focusedId: 1,
};

/**
 * `hx-editor-area` of `@gravionlabs/helix-app` with a list of items: a click opens an item as a preview tab, a double
 * click pins it. The tab menu is the built-in one of the area (close, split). The page keeps `HxEditorTabs.state` in `localStorage`,
 * restores it on load and has a button that resets it.
 */
@Component({
  selector: 'app-editor-area-demo',
  imports: [
    HxButton,
    HxEditorArea,
    HxEditorEmptyTemplate,
    HxEditorTabTemplate,
    SourceTabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './editor-area-demo.html',
})
export class EditorAreaDemo {
  protected readonly model = inject(HxEditorTabs);
  protected readonly items = ITEMS;

  constructor() {
    this.model.restore(readStored(), {
      keep: (id) => ITEMS.some((item) => item.id === id),
    });
    effect(() => {
      const state = this.model.state();
      try {
        localStorage.setItem(EDITOR_AREA_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // storage is full or blocked: the page just does not keep its state
      }
    });
  }

  protected readonly tabItem = (id: string) => ({
    label: id,
    icon: ITEMS.find((item) => item.id === id)?.icon,
  });

  protected openPreview(id: string): void {
    this.model.open(id);
  }

  protected openPinned(id: string): void {
    this.model.open(id, { pin: true });
  }

  /** Empties the area to one group without tabs and forgets the stored state. */
  protected reset(): void {
    this.model.restore(EMPTY_STATE);
    try {
      localStorage.removeItem(EDITOR_AREA_STORAGE_KEY);
    } catch {
      // nothing stored that could be removed
    }
  }
}

function readStored(): unknown {
  try {
    const raw = localStorage.getItem(EDITOR_AREA_STORAGE_KEY);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}
