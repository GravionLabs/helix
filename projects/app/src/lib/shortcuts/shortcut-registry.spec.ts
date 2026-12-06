import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type HxCommand, HxCommandRegistry } from '../commands/command-registry';
import { HxShortcutRegistry } from './shortcut-registry';

function command(id: string, shortcut?: string): HxCommand {
  return { id, title: id, run: () => undefined, ...(shortcut === undefined ? {} : { shortcut }) };
}

function platform(name: string | null): void {
  if (name === null) document.documentElement.removeAttribute('data-platform');
  else document.documentElement.setAttribute('data-platform', name);
}

describe('HxShortcutRegistry', () => {
  let commands: HxCommandRegistry;
  let shortcuts: HxShortcutRegistry;

  function setUp(name = 'linux'): void {
    platform(name);
    commands = TestBed.inject(HxCommandRegistry);
    shortcuts = TestBed.inject(HxShortcutRegistry);
  }

  afterEach(() => platform(null));

  describe('on linux', () => {
    beforeEach(() => setUp());

    it('binds a command to its default', () => {
      commands.register(command('search', 'Mod+K'));
      commands.register(command('plain'));

      expect(shortcuts.bindingOf('search')).toBe('Mod+K');
      expect(shortcuts.bindingOf('plain')).toBe('');
      expect(shortcuts.bindingOf('unknown')).toBe('');
      expect(shortcuts.bindings()).toEqual({ search: 'Mod+K', plain: '' });
      expect(shortcuts.isOverridden('search')).toBe(false);
    });

    it('assigns a binding and resets it to the default', () => {
      commands.register(command('search', 'Mod+K'));

      shortcuts.assign('search', 'Mod+J');
      expect(shortcuts.bindingOf('search')).toBe('Mod+J');
      expect(shortcuts.overrides()).toEqual({ search: 'Mod+J' });
      expect(shortcuts.isOverridden('search')).toBe(true);

      shortcuts.reset('search');
      expect(shortcuts.bindingOf('search')).toBe('Mod+K');
      expect(shortcuts.overrides()).toEqual({});
      expect('search' in shortcuts.overrides()).toBe(false);
    });

    it("unbinds a command with ''", () => {
      commands.register(command('search', 'Mod+K'));

      shortcuts.assign('search', '');

      expect(shortcuts.bindingOf('search')).toBe('');
      expect(shortcuts.keysOf('search')).toEqual([]);
      expect(shortcuts.ariaOf('search')).toBe('');
      expect(shortcuts.overrides()).toEqual({ search: '' });
      expect(shortcuts.isOverridden('search')).toBe(true);
    });

    it('stores a binding equal to the default as no override', () => {
      commands.register(command('search', 'Mod+K'));
      commands.register(command('plain'));
      shortcuts.assign('search', 'Mod+J');

      shortcuts.assign('search', 'Mod+K');
      shortcuts.assign('plain', '');

      expect(shortcuts.overrides()).toEqual({});
      expect(shortcuts.bindingOf('search')).toBe('Mod+K');
    });

    it('reports two commands on the same binding as a conflict of both', () => {
      commands.register(command('search', 'Mod+K'));
      commands.register(command('palette', 'Mod+P'));
      commands.register(command('other', 'Mod+O'));

      shortcuts.assign('palette', 'Ctrl+K');

      expect(shortcuts.conflicts()).toEqual([['search', 'palette']]);
      expect(shortcuts.conflictsOf('search')).toEqual(['palette']);
      expect(shortcuts.conflictsOf('palette')).toEqual(['search']);
      expect(shortcuts.conflictsOf('other')).toEqual([]);
      // assign takes the binding from no other command.
      expect(shortcuts.bindingOf('search')).toBe('Mod+K');
    });

    it('applies overrides set from outside', () => {
      commands.register(command('search', 'Mod+K'));
      commands.register(command('save', 'Mod+S'));

      shortcuts.overrides.set({ search: 'Mod+J', save: '' });

      expect(shortcuts.bindings()).toEqual({ search: 'Mod+J', save: '' });
    });

    it('keeps an override of an unregistered command and applies it once the command registers', () => {
      commands.register(command('search', 'Mod+K'));
      shortcuts.overrides.set({ plugin: 'Mod+L' });

      shortcuts.assign('search', 'Mod+J');
      shortcuts.reset('search');
      expect(shortcuts.overrides()).toEqual({ plugin: 'Mod+L' });
      expect(shortcuts.bindingOf('plugin')).toBe('');

      commands.register(command('plugin', 'Mod+P'));
      expect(shortcuts.bindingOf('plugin')).toBe('Mod+L');
      expect(shortcuts.isOverridden('plugin')).toBe(true);
    });

    it('stores an assignment for an unregistered command', () => {
      shortcuts.assign('plugin', 'Mod+L');
      expect(shortcuts.overrides()).toEqual({ plugin: 'Mod+L' });
    });

    it('writes overrides once per assign and reset', () => {
      commands.register(command('search', 'Mod+K'));
      let writes = 0;
      TestBed.runInInjectionContext(() =>
        effect(() => {
          shortcuts.overrides();
          writes++;
        }),
      );
      TestBed.tick();
      writes = 0;

      shortcuts.assign('search', 'Mod+J');
      TestBed.tick();
      expect(writes).toBe(1);

      shortcuts.reset('search');
      TestBed.tick();
      expect(writes).toBe(2);
    });

    it('returns the same keys array while the binding is unchanged', () => {
      commands.register(command('search', 'Mod+K'));
      const keys = shortcuts.keysOf('search');

      expect(keys).toEqual(['Ctrl', 'K']);
      expect(shortcuts.ariaOf('search')).toBe('Control+K');
      commands.register(command('save', 'Mod+S'));
      shortcuts.assign('save', 'Mod+Shift+S');
      expect(shortcuts.keysOf('search')).toBe(keys);

      shortcuts.assign('search', 'Mod+J');
      expect(shortcuts.keysOf('search')).toEqual(['Ctrl', 'J']);
      shortcuts.reset('search');
      expect(shortcuts.keysOf('search')).toBe(keys);
    });

    it('gives no keys for a binding hxShortcut rejects', () => {
      commands.register(command('search', 'Mod+K'));
      shortcuts.overrides.set({ search: 'Hyper+K' });

      expect(shortcuts.bindingOf('search')).toBe('Hyper+K');
      expect(shortcuts.keysOf('search')).toEqual([]);
      expect(shortcuts.ariaOf('search')).toBe('');
    });
  });

  describe('on macos', () => {
    beforeEach(() => setUp('macos'));

    it('shows the Apple symbols', () => {
      commands.register(command('search', 'Mod+Shift+K'));

      expect(shortcuts.keysOf('search')).toEqual(['⇧', '⌘', 'K']);
      expect(shortcuts.ariaOf('search')).toBe('Shift+Meta+K');
    });

    it('does not report Ctrl+K and Mod+K as a conflict', () => {
      commands.register(command('search', 'Mod+K'));
      commands.register(command('palette', 'Ctrl+K'));

      expect(shortcuts.conflicts()).toEqual([]);
      expect(shortcuts.conflictsOf('search')).toEqual([]);
    });
  });
});
