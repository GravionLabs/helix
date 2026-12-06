import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
  HxCommandPalette,
  HxCommandRegistry,
  HxPaletteRegistry,
  HxShortcutRegistry,
} from '@gravionlabs/helix-app';
import { HxButton, HxSwitch, HxTooltip } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** The headings the mode `#` lists. */
const HEADINGS = ['Introduction', 'Installation', 'Commands', 'Palette modes', 'Recently used'];

/** The commands with a button, tooltip and default binding. */
const BUTTONS = [
  { id: 'demo.new', title: 'New file' },
  { id: 'demo.save', title: 'Save file' },
  { id: 'demo.tag', title: 'Create tag' },
] as const;

/**
 * The command registry and the palette of `@gravionlabs/helix-app` with sample commands in two groups (one
 * conditional, bound to a switch), a button that opens the palette, the mode `#` over a list of headings and a line
 * with default bindings (`Mod+Shift+P` opens the palette), a button per command with the binding in its tooltip, the last command run and the `recent` list.
 */
@Component({
  selector: 'app-commands-demo',
  imports: [HxButton, HxCommandPalette, HxSwitch, HxTooltip, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './commands-demo.html',
})
export class CommandsDemo {
  protected readonly palette = inject(HxPaletteRegistry);
  protected readonly shortcuts = inject(HxShortcutRegistry);
  protected readonly buttons = BUTTONS;
  private readonly commands = inject(HxCommandRegistry);
  protected readonly lastRun = signal('none');
  protected readonly lastHeading = signal('none');
  /** The condition of "Publish". */
  protected readonly canPublish = signal(true);

  constructor() {
    const commands = this.commands;
    const run = (title: string) => () => this.lastRun.set(title);
    const undo = [
      commands.register({
        id: 'demo.new',
        title: 'New file',
        group: 'File',
        shortcut: 'Mod+N',
        run: run('New file'),
      }),
      commands.register({
        id: 'demo.save',
        title: 'Save file',
        group: 'File',
        shortcut: 'Mod+S',
        run: run('Save file'),
      }),
      commands.register({
        id: 'demo.publish',
        title: 'Publish',
        group: 'Release',
        detail: 'Only while the switch is on',
        enabled: () => this.canPublish(),
        run: run('Publish'),
      }),
      commands.register({
        id: 'demo.tag',
        title: 'Create tag',
        group: 'Release',
        shortcut: 'Mod+Shift+T',
        run: run('Create tag'),
      }),
      commands.register({
        id: 'demo.palette',
        title: 'Open the palette',
        group: 'Palette',
        shortcut: 'Mod+Shift+P',
        run: () => this.palette.open(),
      }),
      this.palette.registerMode({
        id: 'demo.headings',
        prefix: '#',
        label: 'headings',
        placeholder: 'Go to a heading',
        items: () => HEADINGS.map((h) => ({ id: h, label: h })),
        run: (item) => this.lastHeading.set(item.label),
      }),
    ];
    inject(DestroyRef).onDestroy(() => {
      undo.forEach((remove) => remove());
      this.palette.close();
    });
  }

  protected run(id: string): void {
    this.commands.execute(id);
  }

  protected setPublish(event: Event): void {
    this.canPublish.set((event.target as HTMLInputElement).checked);
  }
}
