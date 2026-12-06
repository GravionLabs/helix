import { afterEach, describe, expect, it, vi } from 'vitest';
import { hxBindingFromEvent, hxCanonicalBinding, hxIsBindingAllowed } from './binding';
import { hxShortcut } from './shortcut';

function platform(name: string | null): void {
  if (name === null) document.documentElement.removeAttribute('data-platform');
  else document.documentElement.setAttribute('data-platform', name);
}

function key(init: KeyboardEventInit & { key: string }): KeyboardEvent {
  return new KeyboardEvent('keydown', init);
}

afterEach(() => {
  platform(null);
  vi.restoreAllMocks();
});

describe('hxBindingFromEvent', () => {
  it('round-trips through hxShortcut.matches', () => {
    const events: [string, KeyboardEventInit & { key: string }][] = [
      ['macos', { key: 'k', code: 'KeyK', metaKey: true }],
      ['windows', { key: 'k', code: 'KeyK', ctrlKey: true }],
      ['windows', { key: '$', code: 'Digit4', shiftKey: true, ctrlKey: true }],
      ['macos', { key: 'å', code: 'KeyA', altKey: true, metaKey: true }],
      ['linux', { key: 'ArrowLeft', code: 'ArrowLeft', ctrlKey: true, shiftKey: true }],
      ['linux', { key: 'F5', code: 'F5' }],
      ['macos', { key: ' ', code: 'Space', ctrlKey: true }],
      ['windows', { key: ',', code: 'Comma', ctrlKey: true }],
    ];
    for (const [name, init] of events) {
      platform(name);
      const event = key(init);
      const binding = hxBindingFromEvent(event);
      expect(binding).not.toBeNull();
      expect(hxShortcut(binding as string).matches(event)).toBe(true);
    }
  });

  it('names the keys', () => {
    platform('windows');
    expect(hxBindingFromEvent(key({ key: '$', code: 'Digit4', shiftKey: true }))).toBe('Shift+4');
    expect(hxBindingFromEvent(key({ key: ' ', ctrlKey: true }))).toBe('Mod+Space');
    expect(hxBindingFromEvent(key({ key: 'Enter' }))).toBe('Enter');
    expect(hxBindingFromEvent(key({ key: 'k', metaKey: true, altKey: true, ctrlKey: true }))).toBe(
      'Mod+Alt+Meta+K',
    );
    platform('macos');
    expect(hxBindingFromEvent(key({ key: 'å', code: 'KeyA', altKey: true }))).toBe('Alt+A');
  });

  it('maps Command to Mod and Control to Ctrl on Apple', () => {
    platform('macos');
    expect(hxBindingFromEvent(key({ key: 'k', metaKey: true }))).toBe('Mod+K');
    expect(hxBindingFromEvent(key({ key: 'k', ctrlKey: true }))).toBe('Ctrl+K');
  });

  it('maps Control to Mod elsewhere, without reading navigator.platform', () => {
    const spy = vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    for (const name of ['windows', 'linux']) {
      platform(name);
      expect(hxBindingFromEvent(key({ key: 'k', ctrlKey: true }))).toBe('Mod+K');
    }
    platform('windows');
    expect(hxBindingFromEvent(key({ key: 'k', metaKey: true }))).toBe('Meta+K');
    expect(spy).not.toHaveBeenCalled();
  });

  it('returns null for a modifier alone and during a composition', () => {
    for (const k of ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Dead']) {
      expect(hxBindingFromEvent(key({ key: k, shiftKey: true }))).toBeNull();
    }
    expect(hxBindingFromEvent(key({ key: 'a', isComposing: true }))).toBeNull();
  });

  it('returns null for the + key, which no spec spells', () => {
    platform('windows');
    expect(hxBindingFromEvent(key({ key: '+', code: 'Equal', ctrlKey: true }))).toBeNull();
    expect(hxBindingFromEvent(key({ key: '+', code: 'Equal', shiftKey: true }))).toBeNull();
  });

  it('keeps a punctuation key that Shift changed', () => {
    platform('windows');
    const binding = hxBindingFromEvent(
      key({ key: '<', code: 'Comma', ctrlKey: true, shiftKey: true }),
    );
    expect(binding).toBe('Mod+Shift+<');
    expect(
      hxShortcut(binding as string).matches(
        key({ key: '<', code: 'Comma', ctrlKey: true, shiftKey: true }),
      ),
    ).toBe(true);
  });
});

describe('hxCanonicalBinding', () => {
  it('gives one spelling', () => {
    expect(hxCanonicalBinding('shift+mod+k')).toBe(hxCanonicalBinding('Mod+Shift+K'));
    expect(hxCanonicalBinding('Shift+Mod+K')).toBe(hxCanonicalBinding('Mod+Shift+K'));
    expect(hxCanonicalBinding('')).toBe('');
  });

  it('equates Ctrl and Mod only where Control is the main modifier', () => {
    platform('windows');
    expect(hxCanonicalBinding('Ctrl+K')).toBe(hxCanonicalBinding('Mod+K'));
    platform('macos');
    expect(hxCanonicalBinding('Ctrl+K')).not.toBe(hxCanonicalBinding('Mod+K'));
  });
});

describe('hxIsBindingAllowed', () => {
  it('allows what does not eat typed text', () => {
    expect(hxIsBindingAllowed('K')).toBe(false);
    expect(hxIsBindingAllowed('Shift+K')).toBe(false);
    expect(hxIsBindingAllowed('Mod+K')).toBe(true);
    expect(hxIsBindingAllowed('Alt+K')).toBe(true);
    expect(hxIsBindingAllowed('F5')).toBe(true);
    expect(hxIsBindingAllowed('')).toBe(false);
  });
});
