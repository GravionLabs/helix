import { hxShortcut } from './shortcut';

function press(key: string, init: KeyboardEventInit & { keyCode?: number } = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { key, ...init });
}

describe('hxShortcut', () => {
  const root = document.documentElement;
  const platform = (value: string) => root.setAttribute('data-platform', value);
  const navigatorPlatform = (value: string) =>
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(value);

  afterEach(() => {
    root.removeAttribute('data-platform');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('Mod+K', () => {
    it.each(['macos', 'ios'])('is Command on %s, whatever the navigator says', (value) => {
      navigatorPlatform('Win32');
      platform(value);
      const shortcut = hxShortcut('Mod+K');
      expect(shortcut.keys).toEqual(['⌘', 'K']);
      expect(shortcut.aria).toBe('Meta+K');
      expect(shortcut.matches(press('k', { metaKey: true }))).toBe(true);
      expect(shortcut.matches(press('k', { ctrlKey: true }))).toBe(false);
    });

    it.each(['windows', 'linux', 'android', 'desktop', 'mobile'])(
      'is Control on %s, whatever the navigator says',
      (value) => {
        navigatorPlatform('MacIntel');
        platform(value);
        const shortcut = hxShortcut('Mod+K');
        expect(shortcut.keys).toEqual(['Ctrl', 'K']);
        expect(shortcut.aria).toBe('Control+K');
        expect(shortcut.matches(press('k', { ctrlKey: true }))).toBe(true);
        expect(shortcut.matches(press('k', { metaKey: true }))).toBe(false);
      },
    );

    it.each([
      ['MacIntel', 'Meta+K'],
      ['iPhone', 'Meta+K'],
      ['iPad', 'Meta+K'],
      ['Win32', 'Control+K'],
      ['', 'Control+K'],
    ])('follows the navigator %j on web and without data-platform', (value, aria) => {
      navigatorPlatform(value);
      expect(hxShortcut('Mod+K').aria).toBe(aria);
      platform('web');
      expect(hxShortcut('Mod+K').aria).toBe(aria);
    });

    it('prefers navigator.userAgentData.platform', () => {
      vi.stubGlobal('navigator', { platform: 'Win32', userAgentData: { platform: 'macOS' } });
      expect(hxShortcut('Mod+K').aria).toBe('Meta+K');
    });
  });

  describe('modifier order', () => {
    it('is ⌃ ⌥ ⇧ ⌘ on Apple, in keys and aria', () => {
      platform('macos');
      const shortcut = hxShortcut('Mod+Shift+Alt+Ctrl+k');
      expect(shortcut.keys).toEqual(['⌃', '⌥', '⇧', '⌘', 'K']);
      expect(shortcut.aria).toBe('Control+Alt+Shift+Meta+K');
    });

    it('is Ctrl, Alt, Shift elsewhere, with Meta last and no modifier twice', () => {
      platform('linux');
      const shortcut = hxShortcut('Meta+Shift+Alt+Ctrl+Mod+K');
      expect(shortcut.keys).toEqual(['Ctrl', 'Alt', 'Shift', 'Meta', 'K']);
      expect(shortcut.aria).toBe('Control+Alt+Shift+Meta+K');
    });
  });

  describe('key', () => {
    it('keeps the name of a named key and works without a modifier', () => {
      const shortcut = hxShortcut('Escape');
      expect(shortcut.keys).toEqual(['Escape']);
      expect(shortcut.aria).toBe('Escape');
      expect(shortcut.matches(press('Escape'))).toBe(true);
      expect(shortcut.matches(press('Enter'))).toBe(false);
    });

    it('takes Space for the space bar', () => {
      platform('windows');
      const shortcut = hxShortcut('Mod+Space');
      expect(shortcut.aria).toBe('Control+Space');
      expect(shortcut.matches(press(' ', { ctrlKey: true }))).toBe(true);
    });

    it('finds a letter by its physical key when Option types another character', () => {
      platform('macos');
      const shortcut = hxShortcut('Alt+K');
      expect(shortcut.matches(press('˚', { altKey: true, code: 'KeyK' }))).toBe(true);
      expect(shortcut.matches(press('∆', { altKey: true, code: 'KeyJ' }))).toBe(false);
    });

    it('finds a digit by its physical key when Shift types another character', () => {
      platform('windows');
      const shortcut = hxShortcut('Ctrl+Shift+1');
      const event = press('!', { ctrlKey: true, shiftKey: true, code: 'Digit1' });
      expect(shortcut.matches(event)).toBe(true);
    });

    it('goes by the typed letter of a keyboard layout, not by the physical key', () => {
      platform('windows');
      const event = press('t', { altKey: true, code: 'KeyK' });
      expect(hxShortcut('Alt+K').matches(event)).toBe(false);
    });
  });

  describe('matches', () => {
    beforeEach(() => platform('windows'));

    it('accepts the exact modifiers, with the key in either case', () => {
      const shortcut = hxShortcut('Mod+Shift+K');
      expect(shortcut.matches(press('K', { ctrlKey: true, shiftKey: true }))).toBe(true);
      expect(shortcut.matches(press('k', { ctrlKey: true, shiftKey: true }))).toBe(true);
    });

    it.each([{ shiftKey: true }, { altKey: true }, { metaKey: true }])(
      'rejects the extra modifier %o',
      (extra) => {
        expect(hxShortcut('Mod+K').matches(press('k', { ctrlKey: true, ...extra }))).toBe(false);
      },
    );

    it('rejects a missing modifier and another key', () => {
      expect(hxShortcut('Mod+Shift+K').matches(press('k', { ctrlKey: true }))).toBe(false);
      expect(hxShortcut('Mod+K').matches(press('k'))).toBe(false);
      expect(hxShortcut('Mod+K').matches(press('j', { ctrlKey: true }))).toBe(false);
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      'ignores an IME composition (%o)',
      (composing) => {
        const event = press('Enter', { ctrlKey: true, ...composing });
        expect(hxShortcut('Mod+Enter').matches(event)).toBe(false);
      },
    );
  });

  describe('errors', () => {
    it.each(['Cmd+K', 'mod+K', 'Mod++K'])('throws on the unknown modifier in %j', (spec) => {
      expect(() => hxShortcut(spec)).toThrow('unknown modifier');
    });

    it.each(['', 'Mod+', 'Mod+Shift'])('throws on %j, which has no key', (spec) => {
      expect(() => hxShortcut(spec)).toThrow('must end with a key');
    });
  });
});
