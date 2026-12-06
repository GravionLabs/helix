import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HxDialog, HxQuickPick, type HxQuickPickItem } from '@gravionlabs/helix-ui';
import { type HxCommand, HxCommandRegistry } from './command-registry';
import { HxPaletteRegistry } from './palette-registry';

/** The row of a command. One place, so later PBIs can add the key caps. */
function toItem(command: HxCommand): HxQuickPickItem {
  return {
    id: command.id,
    label: command.title,
    detail: command.detail,
    icon: command.icon,
    group: command.group,
  };
}

/** Ungrouped commands first, then the groups in the order of their first command. */
function groupOrder(commands: readonly HxCommand[]): HxCommand[] {
  const groups: (string | undefined)[] = [undefined];
  for (const c of commands) if (!groups.includes(c.group)) groups.push(c.group);
  return groups.flatMap((g) => commands.filter((c) => c.group === g));
}

/**
 * The command palette: the commands of `HxCommandRegistry` in a dialog at the top of the screen. Place it once in the
 * app and open it with `HxPaletteRegistry`.
 *
 * ```html
 * <hx-command-palette />
 * ```
 *
 * Enter or a click closes the palette and then runs the command. Escape and a click on the mask close it.
 */
@Component({
  selector: 'hx-command-palette',
  imports: [HxDialog, HxQuickPick],
  templateUrl: './command-palette.html',
  styleUrl: './command-palette.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxCommandPalette {
  private readonly commands = inject(HxCommandRegistry);
  protected readonly palette = inject(HxPaletteRegistry);

  /** Accessible name of the dialog. */
  readonly ariaLabel = input('Command palette');
  readonly placeholder = input('Type a command');

  protected readonly items = computed(() => {
    // opening reads the conditions again, also those that read no signal
    this.palette.opened();
    return groupOrder(this.commands.commands().filter((c) => c.enabled?.() ?? true)).map(toItem);
  });

  protected onVisible(visible: boolean): void {
    if (!visible) this.palette.close();
  }

  protected onPicked(item: HxQuickPickItem): void {
    this.palette.close();
    this.commands.execute(item.id);
  }
}
