import { ErrorHandler, signal } from '@angular/core';
import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { type HxCommand, HxCommandRegistry } from './command-registry';

function command(id: string, extra: Partial<HxCommand> = {}): HxCommand {
  return { id, title: id, run: vi.fn<() => unknown>(), ...extra };
}

describe('HxCommandRegistry', () => {
  let registry: HxCommandRegistry;
  let handleError: Mock<(error: unknown) => void>;
  const ids = () => registry.commands().map((c) => c.id);
  const availableIds = () => registry.available().map((c) => c.id);

  beforeEach(() => {
    handleError = vi.fn<(error: unknown) => void>();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
    });
    registry = TestBed.inject(HxCommandRegistry);
  });

  it('starts empty', () => {
    expect(registry.commands()).toEqual([]);
    expect(registry.available()).toEqual([]);
  });

  it('lists registered commands in registration order', () => {
    registry.register(command('b'));
    registry.register(command('a'));
    registry.register(command('c'));

    expect(ids()).toEqual(['b', 'a', 'c']);
  });

  it('removes a command with the returned function', () => {
    const unregister = registry.register(command('a'));
    registry.register(command('b'));

    unregister();

    expect(ids()).toEqual(['b']);
    expect(registry.get('a')).toBeUndefined();
  });

  it('replaces a command with the same id in its place; the first unregister function then removes nothing', () => {
    const first = command('a', { title: 'First' });
    const second = command('a', { title: 'Second' });
    const unregisterFirst = registry.register(first);
    registry.register(command('b'));
    const unregisterSecond = registry.register(second);

    expect(ids()).toEqual(['a', 'b']);
    expect(registry.get('a')).toBe(second);

    unregisterFirst();
    expect(registry.get('a')).toBe(second);

    unregisterSecond();
    expect(ids()).toEqual(['b']);
  });

  it('get returns the command or undefined', () => {
    const a = command('a');
    registry.register(a);

    expect(registry.get('a')).toBe(a);
    expect(registry.get('missing')).toBeUndefined();
  });

  it('isEnabled holds for a command without a condition and follows the condition', () => {
    const on = signal(false);
    registry.register(command('always'));
    registry.register(command('conditional', { enabled: () => on() }));

    expect(registry.isEnabled('always')).toBe(true);
    expect(registry.isEnabled('conditional')).toBe(false);
    expect(registry.isEnabled('missing')).toBe(false);

    on.set(true);
    expect(registry.isEnabled('conditional')).toBe(true);
  });

  describe('execute', () => {
    it('calls run once and returns true', () => {
      const a = command('a');
      registry.register(a);

      expect(registry.execute('a')).toBe(true);
      expect(a.run).toHaveBeenCalledOnce();
    });

    it('returns false for an unknown id', () => {
      expect(registry.execute('missing')).toBe(false);
    });

    it('returns false and does not run a command whose condition is false', () => {
      const a = command('a', { enabled: () => false });
      registry.register(a);

      expect(registry.execute('a')).toBe(false);
      expect(a.run).not.toHaveBeenCalled();
    });

    it('reports what run throws to the ErrorHandler once, returns true and keeps the command', () => {
      const error = new Error('boom');
      const a = command('a', {
        run: vi.fn<() => never>(() => {
          throw error;
        }),
      });
      registry.register(a);

      expect(registry.execute('a')).toBe(true);
      expect(handleError).toHaveBeenCalledExactlyOnceWith(error);
      expect(registry.get('a')).toBe(a);

      expect(registry.execute('a')).toBe(true);
      expect(a.run).toHaveBeenCalledTimes(2);
    });

    it('reports a rejected promise of run to the ErrorHandler once without waiting for it', async () => {
      const error = new Error('async boom');
      let reject!: (reason: unknown) => void;
      const a = command('a', {
        run: vi.fn<() => Promise<unknown>>(
          () =>
            new Promise((_, r) => {
              reject = r;
            }),
        ),
      });
      registry.register(a);

      expect(registry.execute('a')).toBe(true);
      expect(handleError).not.toHaveBeenCalled();

      const reported = new Promise<void>((resolve) =>
        handleError.mockImplementation(() => resolve()),
      );
      reject(error);
      await reported;

      expect(handleError).toHaveBeenCalledExactlyOnceWith(error);
      expect(registry.get('a')).toBe(a);
      expect(registry.execute('a')).toBe(true);
    });

    it('does not report a resolved promise of run', async () => {
      registry.register(command('a', { run: () => Promise.resolve('done') }));

      expect(registry.execute('a')).toBe(true);
      await Promise.resolve();
      await Promise.resolve();

      expect(handleError).not.toHaveBeenCalled();
    });
  });

  describe('available', () => {
    it('leaves out a command whose condition is false', () => {
      registry.register(command('a'));
      registry.register(command('b', { enabled: () => false }));
      registry.register(command('c', { enabled: () => true }));

      expect(availableIds()).toEqual(['a', 'c']);
    });

    it('updates when a signal read by the condition changes', () => {
      const on = signal(false);
      registry.register(command('a', { enabled: () => on() }));
      expect(availableIds()).toEqual([]);

      on.set(true);
      expect(availableIds()).toEqual(['a']);

      on.set(false);
      expect(availableIds()).toEqual([]);
    });

    it('updates on register and unregister', () => {
      const unregister = registry.register(command('a'));
      expect(availableIds()).toEqual(['a']);

      unregister();
      expect(availableIds()).toEqual([]);
    });
  });
});
