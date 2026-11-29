import {
  HX_SETTINGS_GROUP_APPEARANCE,
  type HxSettingsRegistry,
  type HxSettingsSection,
} from '@gravionlabs/helix-desktop';

/** A section of values the demo only shows: `[label, value]` pairs. */
function values(
  id: string,
  title: string,
  entries: readonly (readonly [string, string])[],
  description?: string,
): HxSettingsSection {
  return {
    id,
    title,
    description,
    items: entries.map(([label, value]) => ({
      id: label,
      kind: 'readonly',
      label,
      value: () => value,
    })),
  };
}

/** Registers sample settings in poimen's tree; returns a function that removes them. */
export function registerDemoSettings(registry: HxSettingsRegistry): () => void {
  const undo = [
    registry.registerGroup({ id: 'workspace', title: 'Workspace', order: 10 }),
    registry.registerGroup({ id: 'backend', title: 'Backend', order: 20 }),
    registry.registerPage({
      id: 'appearance-demo',
      group: HX_SETTINGS_GROUP_APPEARANCE,
      title: 'Appearance',
      sections: () => [
        values('theme', 'Theme', [
          ['Appearance', 'System'],
          ['UI font size', '13 px'],
        ]),
        values(
          'terminal',
          'Terminal',
          [
            ['Terminal font family', 'ui-monospace'],
            ['Terminal font size', '13 px'],
          ],
          'The font of every terminal pane.',
        ),
      ],
    }),
    ...(
      [
        ['explorer', 'workspace', 'Explorer', 'Explorer folders', '~/projects'],
        ['spaces', 'workspace', 'Templates', 'Space templates', '3 templates'],
        ['layouts', 'workspace', 'Layouts', 'Named layouts', '2 layouts'],
        ['keyboard', 'workspace', 'Keyboard', 'Shortcuts', 'Default'],
        ['server', 'backend', 'Server', 'Terminal history', '16 MiB per terminal'],
        ['notifications', 'backend', 'Notifications', 'Sound when blocked', 'On'],
        ['agents', 'backend', 'Agents', 'Keep the machine awake', 'Off'],
      ] as const
    ).map(([id, group, title, label, value], order) =>
      registry.registerPage({
        id,
        group,
        title,
        order,
        wide: id === 'layouts' || id === 'keyboard',
        sections: () => [values(id, title, [[label, value]])],
      }),
    ),
  ];
  return () => undo.reverse().forEach((remove) => remove());
}
