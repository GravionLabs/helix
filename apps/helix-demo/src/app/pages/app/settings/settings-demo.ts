import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import { HxButton, HxSwitch } from '@gravionlabs/helix-ui';
import {
  HxCommandRegistry,
  HxSettingsRegistry,
  HxSettingsView,
  hxShortcutSettingsSections,
  type HxSettingsSection,
} from '@gravionlabs/helix-app';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** The id of the app group, and of the pages of it. */
const WORKSPACE = 'workspace';
const PROJECTS = 'projects';
const EDITOR = 'editor';
const SHORTCUTS = 'keyboard-shortcuts';
/** A page id that was renamed to `PROJECTS`; an old deep link to it still opens that page. No other demo uses it. */
const RETIRED_PAGE = 'projects-legacy';

/**
 * The settings view of `@gravionlabs/helix-app` with sample pages: an app group "Workspace" with the pages
 * "Projects" (every item kind) and "Editor" (a form section) and "Keyboard shortcuts" (built with `hxShortcutSettingsSections`), a custom item, a retired page id and a deep link.
 * The route provides `provideHxSettings()`, so the shared page "Appearance" is there as well.
 */
@Component({
  selector: 'app-settings-demo',
  imports: [HxButton, HxSettingsView, HxSwitch, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-demo.html',
})
export class SettingsDemo {
  protected readonly page = signal(PROJECTS);
  /** The phone layout: the list of pages or one page, in a box of 390 px. */
  protected readonly narrow = signal(false);
  protected readonly retired = RETIRED_PAGE;
  protected readonly collapsed = signal<readonly string[]>([]);

  /** The values of "Projects": they are changed at once. */
  protected readonly openLast = signal(true);
  protected readonly branch = signal('main');
  protected readonly layout = signal('list');
  protected readonly folder = signal('~/projects');
  protected readonly maxTabs = signal(8);
  protected readonly status = signal('Idle');

  /** The values of "Editor" as saved, and as staged in its form. */
  private readonly savedTabSize = signal(2);
  private readonly savedFont = signal('');
  protected readonly tabSize = signal(2);
  protected readonly font = signal('');
  protected readonly dirty = computed(
    () => this.tabSize() !== this.savedTabSize() || this.font() !== this.savedFont(),
  );

  private readonly badge = viewChild.required<TemplateRef<unknown>>('badge');

  constructor() {
    const registry = inject(HxSettingsRegistry);
    const commands = inject(HxCommandRegistry);
    const demoCommands = [
      commands.register({
        id: 'demo.open',
        title: 'Open file',
        group: 'File',
        shortcut: 'Mod+O',
        run: () => {},
      }),
      commands.register({
        id: 'demo.save',
        title: 'Save file',
        group: 'File',
        shortcut: 'Mod+S',
        run: () => {},
      }),
      commands.register({
        id: 'demo.palette',
        title: 'Show the command palette',
        group: 'View',
        shortcut: 'Mod+Shift+P',
        run: () => {},
      }),
    ];
    const undo = [
      registry.registerGroup({ id: WORKSPACE, title: 'Workspace', order: 10 }),
      registry.registerPage({
        id: PROJECTS,
        group: WORKSPACE,
        title: 'Projects',
        order: 10,
        sections: () => [this.projectSection(), this.limitsSection()],
      }),
      registry.registerPage({
        id: EDITOR,
        group: WORKSPACE,
        title: 'Editor',
        order: 20,
        sections: () => [this.editorSection()],
      }),
      registry.registerPage({
        id: SHORTCUTS,
        group: WORKSPACE,
        title: 'Keyboard shortcuts',
        order: 30,
        sections: () => hxShortcutSettingsSections(commands.commands()),
      }),
    ];
    // Retired ids are kept by the registry; the id of the old page now opens "Projects".
    registry.retire(RETIRED_PAGE, PROJECTS);
    inject(DestroyRef).onDestroy(() => [...undo, ...demoCommands].forEach((remove) => remove()));
  }

  /** The deep link: opens "Editor" from outside the view. */
  protected openEditor(): void {
    this.page.set(EDITOR);
  }

  /** A phone app starts with the list, so turning `narrow` on clears the page. */
  protected setNarrow(narrow: boolean): void {
    this.narrow.set(narrow);
    this.page.set(narrow ? '' : PROJECTS);
  }

  /** The button that opens the retired id, as a link from an old version of the app would. */
  protected openRetired(): void {
    this.page.set(RETIRED_PAGE);
  }

  private projectSection(): HxSettingsSection {
    return {
      id: 'general',
      title: 'General',
      description: 'Every kind of item, with its value kept in a signal.',
      items: [
        {
          id: 'open-last',
          kind: 'toggle',
          label: 'Open the last project',
          description: 'On start-up, reopen the project of the last session.',
          get: () => this.openLast(),
          set: (value) => this.openLast.set(value),
        },
        {
          id: 'branch',
          kind: 'select',
          label: 'Default branch',
          options: [
            { value: 'main', label: 'main' },
            { value: 'develop', label: 'develop' },
            { value: 'release', label: 'release/next' },
          ],
          get: () => this.branch(),
          set: (value) => this.branch.set(value),
        },
        {
          id: 'layout',
          kind: 'segmented',
          label: 'Layout',
          options: [
            { value: 'list', label: 'List' },
            { value: 'grid', label: 'Grid' },
          ],
          get: () => this.layout(),
          set: (value) => this.layout.set(value),
        },
        {
          id: 'folder',
          kind: 'text',
          label: 'Project folder',
          placeholder: 'Folder path',
          keywords: ['path', 'directory'],
          get: () => this.folder(),
          set: (value) => this.folder.set(value),
        },
        {
          id: 'index',
          kind: 'readonly',
          label: 'Index',
          value: () => 'Up to date',
          source: () => 'From the project index',
        },
        {
          id: 'reindex',
          kind: 'action',
          label: 'Rebuild the index',
          description: 'Runs the action; the status line below shows the result.',
          buttonLabel: 'Rebuild',
          run: () => this.status.set('Index rebuilt'),
        },
        {
          id: 'status-line',
          kind: 'custom',
          label: 'Status',
          keywords: ['badge', 'state'],
          template: this.badge(),
        },
      ],
    };
  }

  private limitsSection(): HxSettingsSection {
    return {
      id: 'limits',
      title: 'Limits',
      items: [
        {
          id: 'max-tabs',
          kind: 'number',
          label: 'Open tabs',
          min: 1,
          max: 20,
          step: 1,
          get: () => this.maxTabs(),
          set: (value) => this.maxTabs.set(value),
        },
      ],
    };
  }

  private editorSection(): HxSettingsSection {
    return {
      id: 'form',
      title: 'Editor form',
      description: 'Changes are staged until Save.',
      form: {
        dirty: () => this.dirty(),
        save: () => {
          this.savedTabSize.set(this.tabSize());
          this.savedFont.set(this.font());
        },
      },
      items: [
        {
          id: 'tab-size',
          kind: 'number',
          label: 'Tab size',
          min: 1,
          max: 8,
          get: () => this.tabSize(),
          set: (value) => this.tabSize.set(value),
        },
        {
          id: 'font',
          kind: 'text',
          label: 'Font family',
          placeholder: 'Default',
          get: () => this.font(),
          set: (value) => this.font.set(value),
        },
      ],
    };
  }
}
