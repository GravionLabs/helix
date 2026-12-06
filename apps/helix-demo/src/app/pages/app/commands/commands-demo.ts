import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { HxCommandPalette, HxCommandRegistry, HxPaletteRegistry } from '@gravionlabs/helix-app';
import { HxButton, HxSwitch } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** The headings the mode `#` lists. */
const HEADINGS = ['Introduction', 'Installation', 'Commands', 'Palette modes', 'Recently used'];

/**
 * The command registry and the palette of `@gravionlabs/helix-app` with sample commands in two groups (one
 * conditional, bound to a switch), a button that opens the palette, the mode `#` over a list of headings and a line
 * with the last command run and the `recent` list.
 */
@Component({
  selector: 'app-commands-demo',
  imports: [HxButton, HxCommandPalette, HxSwitch, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './commands-demo.html',
})
export class CommandsDemo {
  protected readonly palette = inject(HxPaletteRegistry);
  protected readonly lastRun = signal('none');
  protected readonly lastHeading = signal('none');
  /** The condition of "Publish". */
  protected readonly canPublish = signal(true);

  constructor() {
    const commands = inject(HxCommandRegistry);
    const run = (title: string) => () => this.lastRun.set(title);
    const undo = [
      commands.register({ id: 'demo.new', title: 'New file', group: 'File', run: run('New file') }),
      commands.register({
        id: 'demo.save',
        title: 'Save file',
        group: 'File',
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
        run: run('Create tag'),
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

  protected setPublish(event: Event): void {
    this.canPublish.set((event.target as HTMLInputElement).checked);
  }
}
