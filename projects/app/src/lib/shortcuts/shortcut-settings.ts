import type { HxCommand } from '../commands/command-registry';
import type { HxSettingsSection, HxShortcutSettingItem } from '../settings/settings-model';

/**
 * The sections of a "Keyboard shortcuts" page: one per command `group`, in the order the groups first appear,
 * each with one `shortcut` item per command in registration order. Commands without a group form the first
 * section, without a title.
 *
 * ```ts
 * sections: () => hxShortcutSettingsSections(inject(HxCommandRegistry).commands())
 * ```
 */
export function hxShortcutSettingsSections(
  commands: readonly HxCommand[],
): readonly HxSettingsSection[] {
  const ungrouped: HxShortcutSettingItem[] = [];
  const groups = new Map<string, HxShortcutSettingItem[]>();
  for (const command of commands) {
    const item: HxShortcutSettingItem = {
      id: `shortcut:${command.id}`,
      kind: 'shortcut',
      label: command.title,
      keywords: [command.id, ...(command.shortcut ? [command.shortcut] : [])],
      commandId: command.id,
    };
    if (!command.group) ungrouped.push(item);
    else {
      const items = groups.get(command.group);
      if (items) items.push(item);
      else groups.set(command.group, [item]);
    }
  }
  return [
    ...(ungrouped.length ? [{ id: 'shortcuts', items: ungrouped }] : []),
    ...[...groups].map(([group, items]) => ({
      id: `shortcuts:${group}`,
      title: group,
      items,
    })),
  ];
}
