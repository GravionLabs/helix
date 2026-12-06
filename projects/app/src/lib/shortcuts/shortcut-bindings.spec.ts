import {
  hxAccelerator,
  hxEffectiveBindings,
  hxFindConflicts,
  hxSanitizeBindings,
} from './shortcut-bindings';

function platform(name: string | null): void {
  if (name === null) document.documentElement.removeAttribute('data-platform');
  else document.documentElement.setAttribute('data-platform', name);
}

afterEach(() => platform(null));

describe('hxEffectiveBindings', () => {
  it('takes the override over the default and keeps the default without one', () => {
    expect(hxEffectiveBindings({ a: 'Mod+K', b: 'Mod+B' }, { a: 'Mod+J' })).toEqual({
      a: 'Mod+J',
      b: 'Mod+B',
    });
  });

  it("removes the binding with ''", () => {
    expect(hxEffectiveBindings({ a: 'Mod+K' }, { a: '' })).toEqual({ a: '' });
  });

  it('binds a command without a default through its override', () => {
    expect(hxEffectiveBindings({ a: '' }, { a: 'F2' })).toEqual({ a: 'F2' });
  });

  it('lists only the commands of the defaults', () => {
    expect(hxEffectiveBindings({ a: 'Mod+K' }, { gone: 'Mod+G' })).toEqual({ a: 'Mod+K' });
  });

  it('does not take an inherited key of the overrides', () => {
    const overrides = Object.create({ a: 'Mod+J' }) as Record<string, string>;
    expect(hxEffectiveBindings({ a: 'Mod+K' }, overrides)).toEqual({ a: 'Mod+K' });
  });
});

describe('hxFindConflicts', () => {
  it('groups the commands with the same binding in their order', () => {
    expect(hxFindConflicts({ a: 'Mod+K', b: 'Mod+B', c: 'Mod+K', d: 'Mod+B', e: 'Mod+E' })).toEqual(
      [
        ['a', 'c'],
        ['b', 'd'],
      ],
    );
  });

  it('compares canonically: modifier order and key case', () => {
    expect(hxFindConflicts({ a: 'Shift+Mod+k', b: 'Mod+Shift+K' })).toEqual([['a', 'b']]);
  });

  it('never reports unbound commands', () => {
    expect(hxFindConflicts({ a: '', b: '', c: 'Mod+K' })).toEqual([]);
  });

  it('resolves Mod for the platform', () => {
    platform('linux');
    expect(hxFindConflicts({ a: 'Ctrl+K', b: 'Mod+K' })).toEqual([['a', 'b']]);
    platform('macos');
    expect(hxFindConflicts({ a: 'Ctrl+K', b: 'Mod+K' })).toEqual([]);
    expect(hxFindConflicts({ a: 'Meta+K', b: 'Mod+K' })).toEqual([['a', 'b']]);
  });
});

describe('hxSanitizeBindings', () => {
  it('returns {} for what is not an object', () => {
    for (const raw of [null, undefined, [], ['Mod+K'], 'Mod+K', 1, true]) {
      expect(hxSanitizeBindings(raw)).toEqual({});
    }
  });

  it('keeps string values and drops the others', () => {
    expect(hxSanitizeBindings({ a: 'Mod+K', b: '', c: 1, d: null, e: { x: 'y' } })).toEqual({
      a: 'Mod+K',
      b: '',
    });
  });
});

describe('hxAccelerator', () => {
  it('maps Mod and the arrow keys', () => {
    expect(hxAccelerator('Mod+Shift+ArrowLeft')).toBe('CmdOrCtrl+Shift+Left');
    expect(hxAccelerator('Mod+ArrowRight')).toBe('CmdOrCtrl+Right');
    expect(hxAccelerator('Alt+ArrowUp')).toBe('Alt+Up');
    expect(hxAccelerator('Ctrl+ArrowDown')).toBe('Ctrl+Down');
  });

  it('keeps Ctrl, Alt, Shift and the key', () => {
    expect(hxAccelerator('Ctrl+Alt+Shift+K')).toBe('Ctrl+Alt+Shift+K');
    expect(hxAccelerator('Mod+,')).toBe('CmdOrCtrl+,');
    expect(hxAccelerator('F5')).toBe('F5');
    expect(hxAccelerator('Mod+Enter')).toBe('CmdOrCtrl+Enter');
  });

  it('upper-cases a letter key and maps Meta to Super', () => {
    expect(hxAccelerator('Mod+k')).toBe('CmdOrCtrl+K');
    expect(hxAccelerator('Meta+K')).toBe('Super+K');
  });

  it("returns '' for ''", () => {
    expect(hxAccelerator('')).toBe('');
  });
});
