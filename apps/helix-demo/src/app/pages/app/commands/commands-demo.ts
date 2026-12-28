import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  type WritableSignal,
} from '@angular/core';
import {
  HxCommandPalette,
  HxCommandRegistry,
  HxPaletteRegistry,
  HxShortcutRegistry,
} from '@gravionlabs/helix-app';
import {
  HxButton,
  HxKbd,
  type HxQuickPickItem,
  hxShortcut,
  HxSwitch,
  HxTooltip,
} from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import {
  COMMANDS,
  type DemoCondition,
  HEADINGS,
  MANY_COMMANDS,
  PEOPLE,
  PEOPLE_DELAY,
  PREFIX_SAMPLE,
  rankHelp,
  SWITCHES,
} from './commands-demo-data';

const PEOPLE_MODE = 'demo.people';

/**
 * A tour of the command registry and the palette of `@gravionlabs/helix-app`: commands in three groups (some bound to
 * switches), the modes `#`, `@` (an async source) and `?` (ranks itself), the hints (the prefixes, and in `#` its own keys) and the prefix option, and the
 * result of what ran last.
 */
@Component({
  selector: 'app-commands-demo',
  imports: [HxButton, HxCommandPalette, HxKbd, HxSwitch, HxTooltip, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './commands-demo.html',
  styleUrl: './commands-demo.scss',
})
export class CommandsDemo {
  protected readonly palette = inject(HxPaletteRegistry);
  protected readonly shortcuts = inject(HxShortcutRegistry);
  private readonly commands = inject(HxCommandRegistry);

  protected readonly switches = SWITCHES;
  protected readonly prefixSample = PREFIX_SAMPLE;
  protected readonly groups = (['File', 'Release', 'View'] as const).map((name) => ({
    name,
    commands: COMMANDS.filter((c) => c.group === name),
  }));
  protected readonly conditions: Record<DemoCondition, WritableSignal<boolean>> = {
    changes: signal(true),
    canPublish: signal(true),
    released: signal(false),
    many: signal(false),
  };

  protected readonly lastRun = signal('none');
  protected readonly lastHeading = signal('none');
  protected readonly lastPerson = signal('none');
  protected readonly lastHelp = signal('none');

  /** The answer of the simulated request; `null` until it arrived. */
  private readonly people = signal<readonly HxQuickPickItem[] | null>(null);
  private readonly peopleWanted = computed(
    () =>
      this.palette.isOpen() && this.palette.parse(this.palette.query()).mode?.id === PEOPLE_MODE,
  );

  constructor() {
    effect((onCleanup) => {
      if (!this.peopleWanted()) return;
      const request = setTimeout(() => this.people.set(PEOPLE), PEOPLE_DELAY);
      onCleanup(() => clearTimeout(request));
    });

    const undo = COMMANDS.map(({ needs, ...command }) =>
      this.commands.register({
        ...command,
        enabled: needs && this.conditions[needs],
        run:
          command.id === 'demo.palette'
            ? () => this.palette.open()
            : () => this.lastRun.set(command.title),
      }),
    );

    undo.push(
      ...MANY_COMMANDS.map((command) =>
        this.commands.register({
          ...command,
          enabled: this.conditions.many,
          run: () => this.lastRun.set(command.title),
        }),
      ),
    );

    const people = this.people;
    const enter = hxShortcut('Enter').keys;
    const modEnter = hxShortcut('Mod+Enter').keys;
    undo.push(
      this.palette.registerMode({
        id: 'demo.headings',
        prefix: '#',
        label: 'headings',
        placeholder: 'Go to a heading',
        emptyMessage: 'No heading found',
        items: () => HEADINGS,
        hints: () => [
          { keys: enter, label: 'go to the heading' },
          { keys: modEnter, label: 'open in a new tab' },
        ],
        run: (item, { mod }) => this.lastHeading.set(mod ? `${item.label} (new tab)` : item.label),
      }),
      this.palette.registerMode({
        id: PEOPLE_MODE,
        prefix: '@',
        label: 'people',
        placeholder: 'Find a person',
        // a getter: the palette reads it again when the answer arrives
        get emptyMessage() {
          return people() ? 'No person found' : 'Loading people…';
        },
        items: () => people() ?? [],
        run: (item) => this.lastPerson.set(item.label),
      }),
      this.palette.registerMode({
        id: 'demo.help',
        prefix: '?',
        label: 'help',
        placeholder: 'Search the help of the palette',
        emptyMessage: 'No help found',
        filter: false,
        items: rankHelp,
        run: (item) => this.lastHelp.set(item.label),
      }),
    );

    inject(DestroyRef).onDestroy(() => {
      undo.forEach((remove) => remove());
      this.palette.close();
    });
  }

  protected isEnabled(id: string): boolean {
    return this.commands.isEnabled(id);
  }

  protected run(id: string): void {
    this.commands.execute(id);
  }

  protected setCondition(key: DemoCondition, event: Event): void {
    this.conditions[key].set((event.target as HTMLInputElement).checked);
  }
}
