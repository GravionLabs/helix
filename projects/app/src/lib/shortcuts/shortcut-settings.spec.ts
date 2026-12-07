import type { HxCommand } from '../commands/command-registry';
import { hxShortcutSettingsSections } from './shortcut-settings';

function command(id: string, extra: Partial<HxCommand> = {}): HxCommand {
  return { id, title: `Title ${id}`, run: () => undefined, ...extra };
}

describe('hxShortcutSettingsSections', () => {
  it('returns nothing without commands', () => {
    expect(hxShortcutSettingsSections([])).toEqual([]);
  });

  it('builds a section per group in group order with the commands in registration order', () => {
    const sections = hxShortcutSettingsSections([
      command('b1', { group: 'View' }),
      command('a1', { group: 'File' }),
      command('b2', { group: 'View' }),
    ]);

    expect(sections.map((s) => s.title)).toEqual(['View', 'File']);
    expect(sections[0]!.items.map((i) => i.id)).toEqual(['shortcut:b1', 'shortcut:b2']);
    expect(sections[1]!.items.map((i) => i.id)).toEqual(['shortcut:a1']);
  });

  it('puts commands without a group into a first section without title', () => {
    const sections = hxShortcutSettingsSections([
      command('g', { group: 'File' }),
      command('plain'),
    ]);

    expect(sections.map((s) => s.title)).toEqual([undefined, 'File']);
    expect(sections[0]!.items.map((i) => i.id)).toEqual(['shortcut:plain']);
  });

  it('makes a shortcut item with the title as label and the id and binding as keywords', () => {
    const [section] = hxShortcutSettingsSections([command('open', { shortcut: 'Mod+O' })]);

    expect(section!.items).toEqual([
      {
        id: 'shortcut:open',
        kind: 'shortcut',
        label: 'Title open',
        keywords: ['open', 'Mod+O'],
        commandId: 'open',
      },
    ]);
  });

  it('has only the id as keyword for a command without a binding', () => {
    const [section] = hxShortcutSettingsSections([command('plain')]);

    expect(section!.items[0]!.keywords).toEqual(['plain']);
  });

  it('gives every section a unique id', () => {
    const ids = hxShortcutSettingsSections([
      command('a'),
      command('b', { group: 'X' }),
      command('c', { group: 'Y' }),
    ]).map((s) => s.id);

    expect(new Set(ids).size).toBe(3);
  });
});
