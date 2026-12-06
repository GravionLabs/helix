import { TestBed } from '@angular/core/testing';
import { provideHxCommandPalette, type HxPaletteMode, HxPaletteRegistry } from './palette-registry';

function mode(prefix: string, extra: Partial<HxPaletteMode> = {}): HxPaletteMode {
  return {
    id: `m${prefix}`,
    prefix,
    label: `label ${prefix}`,
    items: () => [],
    run: vi.fn<(item: unknown) => void>(),
    ...extra,
  };
}

describe('HxPaletteRegistry modes', () => {
  const registry = () => TestBed.inject(HxPaletteRegistry);

  it('has the commands mode without prefix', () => {
    expect(
      registry()
        .modes()
        .map((m) => [m.id, m.prefix]),
    ).toEqual([['commands', '']]);
    expect(registry().parse('open').mode?.id).toBe('commands');
    expect(registry().parse('open').text).toBe('open');
  });

  it('selects the mode by the first character and passes the rest', () => {
    const headings = mode('#');
    registry().registerMode(headings);
    expect(registry().parse('#intro')).toEqual({ mode: headings, text: 'intro' });
    expect(registry().parse('#')).toEqual({ mode: headings, text: '' });
  });

  it('uses the mode without prefix with the whole query when no prefix matches', () => {
    registry().registerMode(mode('#'));
    const parsed = registry().parse('a#b');
    expect(parsed.mode?.id).toBe('commands');
    expect(parsed.text).toBe('a#b');
  });

  it('replaces the mode with a taken prefix', () => {
    const first = mode('#');
    const second = mode('#', { id: 'second' });
    registry().registerMode(first);
    const removeSecond = registry().registerMode(second);
    expect(registry().parse('#x').mode).toBe(second);
    expect(registry().modes()).toHaveLength(2);
    removeSecond();
    expect(registry().parse('#x').mode?.id).toBe('commands');
  });

  it('removes a mode; its prefix then belongs to the text', () => {
    const remove = registry().registerMode(mode('#'));
    remove();
    expect(registry().parse('#x')).toMatchObject({ mode: { id: 'commands' }, text: '#x' });
  });

  it('keeps a replacing mode when the replaced one is removed', () => {
    const removeOld = registry().registerMode(mode('#'));
    const next = mode('#', { id: 'next' });
    registry().registerMode(next);
    removeOld();
    expect(registry().parse('#x').mode).toBe(next);
  });

  it('rejects a prefix of more than one character', () => {
    expect(() => registry().registerMode(mode('##'))).toThrow(/at most one character/);
  });

  it('lists hints of the modes with a prefix', () => {
    registry().registerMode(mode('#', { label: 'headings' }));
    registry().registerMode(mode('@', { label: 'symbols' }));
    expect(registry().hints()).toEqual(['# headings', '@ symbols']);
  });

  it('moves the commands to the prefix of provideHxCommandPalette', () => {
    TestBed.configureTestingModule({
      providers: [provideHxCommandPalette({ commandPrefix: '>' })],
    });
    const notes = mode('', { id: 'notes' });
    registry().registerMode(notes);
    expect(registry().parse('>x')).toMatchObject({ mode: { id: 'commands' }, text: 'x' });
    expect(registry().parse('x').mode).toBe(notes);
    expect(registry().hints()).toEqual(['> commands']);
  });

  it('has no mode when the commands have a prefix and no mode without prefix exists', () => {
    TestBed.configureTestingModule({
      providers: [provideHxCommandPalette({ commandPrefix: '>' })],
    });
    expect(registry().parse('x').mode).toBeUndefined();
  });
});
