import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import type { HxCommand } from '../commands/command-registry';
import { HxShortcutRegistry } from './shortcut-registry';

export interface HxShortcutsOptions {
  /** `true` also runs commands on a key repeat (a held key); by default a repeat runs nothing. */
  readonly repeat?: boolean;
  /**
   * Lets the app veto a command for an event, for example inside a terminal or for Command shortcuts the native
   * menu already runs on macOS. `false` leaves the event untouched.
   */
  readonly shouldHandle?: (event: KeyboardEvent, command: HxCommand) => boolean;
}

/**
 * Installs one `keydown` listener on `document` that runs the command bound to the key
 * (`HxShortcutRegistry.handle`). It skips an event that is `defaultPrevented`, a repeat (unless `repeat`), and an
 * event in a text field (`input`, `textarea`, `select`, `contenteditable`) whose binding has no Ctrl, Alt or
 * Meta/Command and is no function key. The listener is removed when the injector is destroyed.
 *
 * ```ts
 * providers: [provideHxShortcuts({ shouldHandle: (event) => !inTerminal(event) })]
 * ```
 */
export function provideHxShortcuts(options: HxShortcutsOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([provideEnvironmentInitializer(() => setUp(options))]);
}

function setUp(options: HxShortcutsOptions): void {
  const registry = inject(HxShortcutRegistry);
  const document = inject(DOCUMENT);
  const listener = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || (event.repeat && !options.repeat)) return;
    const command = registry.commandFor(event);
    if (!command) return;
    if (isEditable(event.target) && !survivesTyping(registry.bindingOf(command.id))) return;
    if (options.shouldHandle && !options.shouldHandle(event, command)) return;
    registry.handle(event);
  };
  document.addEventListener('keydown', listener);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('keydown', listener));
}

/** A binding that cannot be a typed character: it has Ctrl, Alt or Meta/Command, or is a function key. */
function survivesTyping(binding: string): boolean {
  const names = binding.split('+');
  const key = names.pop() ?? '';
  return (
    /^F\d{1,2}$/.test(key) ||
    names.some((n) => n === 'Mod' || n === 'Ctrl' || n === 'Alt' || n === 'Meta')
  );
}

function isEditable(target: EventTarget | null): boolean {
  const element = target as Element | null;
  if (!element || typeof element.closest !== 'function') return false;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName)) return true;
  if ((element as HTMLElement).isContentEditable) return true;
  return element.closest('[contenteditable]:not([contenteditable="false"])') !== null;
}
