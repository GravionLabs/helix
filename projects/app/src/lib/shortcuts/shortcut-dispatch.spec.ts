import { TestBed } from '@angular/core/testing';
import { type HxCommand, HxCommandRegistry } from '../commands/command-registry';
import { type HxShortcutsOptions, provideHxShortcuts } from './shortcut-dispatch';
import { HxShortcutRegistry } from './shortcut-registry';

function key(init: KeyboardEventInit, target: EventTarget = document): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe('provideHxShortcuts', () => {
  let commands: HxCommandRegistry;
  let shortcuts: HxShortcutRegistry;
  const added: HTMLElement[] = [];

  function setUp(options?: HxShortcutsOptions): void {
    document.documentElement.setAttribute('data-platform', 'linux');
    TestBed.configureTestingModule({ providers: [provideHxShortcuts(options)] });
    commands = TestBed.inject(HxCommandRegistry);
    shortcuts = TestBed.inject(HxShortcutRegistry);
  }

  function run(id: string, shortcut: string, extra: Partial<HxCommand> = {}) {
    const fn = vi.fn<() => void>();
    commands.register({ id, title: id, shortcut, run: fn, ...extra });
    return fn;
  }

  function mount(html: string): HTMLElement {
    const host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    added.push(host);
    return host.firstElementChild as HTMLElement;
  }

  afterEach(() => {
    document.documentElement.removeAttribute('data-platform');
    added.splice(0).forEach((el) => el.remove());
  });

  it('runs the command on its binding, follows assign and reset', () => {
    setUp();
    const search = run('search', 'Mod+K');

    expect(key({ key: 'k', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(search).toHaveBeenCalledTimes(1);

    shortcuts.assign('search', 'Mod+J');
    key({ key: 'k', ctrlKey: true });
    expect(search).toHaveBeenCalledTimes(1);
    key({ key: 'j', ctrlKey: true });
    expect(search).toHaveBeenCalledTimes(2);

    shortcuts.reset('search');
    key({ key: 'k', ctrlKey: true });
    expect(search).toHaveBeenCalledTimes(3);
  });

  it('leaves an event without a bound command untouched', () => {
    setUp();
    run('search', 'Mod+K');
    expect(key({ key: 'x', ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it.each([
    '<input>',
    '<textarea></textarea>',
    '<select></select>',
    '<div contenteditable="true"></div>',
  ])('ignores plain keys in %s but not Mod and function keys', (html) => {
    setUp();
    const help = run('help', '?');
    const upper = run('upper', 'Shift+A');
    const search = run('search', 'Mod+K');
    const reload = run('reload', 'F5');
    const field = mount(html);

    expect(key({ key: '?' }, field).defaultPrevented).toBe(false);
    key({ key: 'A', shiftKey: true }, field);
    expect(help).not.toHaveBeenCalled();
    expect(upper).not.toHaveBeenCalled();

    key({ key: 'k', ctrlKey: true }, field);
    key({ key: 'F5' }, field);
    expect(search).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);

    const plain = mount('<button></button>');
    key({ key: '?' }, plain);
    expect(help).toHaveBeenCalledTimes(1);
  });

  it('does not run or prevent a disabled command; the next on the binding runs', () => {
    setUp();
    const first = run('a', 'Mod+K', { enabled: () => false });
    const second = run('b', 'Mod+K');

    expect(key({ key: 'k', ctrlKey: true }).defaultPrevented).toBe(true);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);

    TestBed.inject(HxCommandRegistry).register({
      id: 'b',
      title: 'b',
      shortcut: 'Mod+K',
      run: second,
      enabled: () => false,
    });
    expect(key({ key: 'k', ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('runs nothing for a prevented event, a composition and a repeat', () => {
    setUp();
    const search = run('search', 'Mod+K');
    window.addEventListener('keydown', (e) => e.preventDefault(), { once: true, capture: true });
    key({ key: 'k', ctrlKey: true });
    key({ key: 'k', ctrlKey: true, isComposing: true });
    key({ key: 'k', ctrlKey: true, repeat: true });
    expect(search).not.toHaveBeenCalled();
  });

  it('runs a repeat with the option repeat', () => {
    setUp({ repeat: true });
    const search = run('search', 'Mod+K');
    key({ key: 'k', ctrlKey: true, repeat: true });
    expect(search).toHaveBeenCalledTimes(1);
  });

  it('lets shouldHandle veto', () => {
    const shouldHandle = vi
      .fn<(event: KeyboardEvent, command: HxCommand) => boolean>()
      .mockReturnValue(false);
    setUp({ shouldHandle });
    const search = run('search', 'Mod+K');
    const event = key({ key: 'k', ctrlKey: true });
    expect(event.defaultPrevented).toBe(false);
    expect(search).not.toHaveBeenCalled();
    expect(shouldHandle).toHaveBeenCalledWith(event, expect.objectContaining({ id: 'search' }));
  });

  it('runs the command registered first on a conflict', () => {
    setUp();
    const first = run('a', 'Mod+K');
    const second = run('b', 'Mod+K');
    key({ key: 'k', ctrlKey: true });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('removes the listener with the injector', () => {
    setUp();
    const search = run('search', 'Mod+K');
    TestBed.resetTestingModule();
    key({ key: 'k', ctrlKey: true });
    expect(search).not.toHaveBeenCalled();
  });
});

describe('HxShortcutRegistry.handle without provideHxShortcuts', () => {
  afterEach(() => document.documentElement.removeAttribute('data-platform'));

  it('installs no listener but handles an event', () => {
    document.documentElement.setAttribute('data-platform', 'linux');
    const fn = vi.fn<() => void>();
    TestBed.inject(HxCommandRegistry).register({
      id: 'search',
      title: 's',
      shortcut: 'Mod+K',
      run: fn,
    });
    const shortcuts = TestBed.inject(HxShortcutRegistry);

    expect(key({ key: 'k', ctrlKey: true }).defaultPrevented).toBe(false);
    expect(fn).not.toHaveBeenCalled();

    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
    expect(shortcuts.handle(event)).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(shortcuts.handle(new KeyboardEvent('keydown', { key: 'x' }))).toBe(false);
  });
});
