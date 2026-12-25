import { computed, ErrorHandler, inject, Injectable, signal, untracked } from '@angular/core';

/** A command of the app: the palette, shortcuts, the native menu and buttons run it by id. */
export interface HxCommand {
  /** Unique id; registering the same id again replaces the command. */
  readonly id: string;
  readonly title: string;
  /** The heading the palette lists the command under; its search finds the command by it too. */
  readonly group?: string;
  /** More terms the palette search finds the command by, such as other words for the same thing. */
  readonly keywords?: readonly string[];
  /** CSS classes of the icon. */
  readonly icon?: string;
  /** A second, muted text: what the command is about, or why it cannot run. */
  readonly detail?: string;
  /** The command can run only while this returns `true`; absent means always. Signals read here are tracked. */
  readonly enabled?: () => boolean;
  /** The default key binding, an `hxShortcut` spec such as `Mod+K`; the user overrides it in `HxShortcutRegistry`. */
  readonly shortcut?: string;
  /** What a thrown error or a rejected promise carries goes to Angular's `ErrorHandler`. */
  readonly run: () => unknown;
}

/** The commands of the app. Apps and features register their commands once and run them by id. */
@Injectable({ providedIn: 'root' })
export class HxCommandRegistry {
  private readonly errorHandler = inject(ErrorHandler);
  private readonly registered = signal<readonly HxCommand[]>([]);

  /** All commands in registration order; a replaced command keeps its place. */
  readonly commands = this.registered.asReadonly();

  /** The commands whose `enabled` condition holds. */
  readonly available = computed(() => this.registered().filter(isEnabled));

  /**
   * Registers a command, replacing one with the same id. Returns a function that removes this registration;
   * it does nothing once another command has taken the id.
   */
  register(command: HxCommand): () => void {
    this.registered.update((commands) => {
      const index = commands.findIndex((c) => c.id === command.id);
      if (index < 0) return [...commands, command];
      const next = [...commands];
      next[index] = command;
      return next;
    });
    // By identity: a stale unregister function does not remove the command that replaced this one.
    return () => this.registered.update((commands) => commands.filter((c) => c !== command));
  }

  /** The command with the id, or `undefined`. */
  get(id: string): HxCommand | undefined {
    return this.registered().find((c) => c.id === id);
  }

  /** `true` when the command is registered and its condition holds. */
  isEnabled(id: string): boolean {
    const command = this.get(id);
    return command !== undefined && isEnabled(command);
  }

  /**
   * Runs the command and returns `true`; returns `false` without running for an unknown id or a false
   * condition. Does not wait for a promise of `run`; what `run` throws or rejects with goes to the
   * `ErrorHandler`, never to the caller.
   */
  execute(id: string): boolean {
    // Untracked: executing from an effect or a computed must not depend on the registry or on `run`.
    return untracked(() => {
      const command = this.get(id);
      if (!command || !isEnabled(command)) return false;
      try {
        const result = command.run();
        if (isThenable(result)) {
          result.then(undefined, (error: unknown) => this.errorHandler.handleError(error));
        }
      } catch (error) {
        this.errorHandler.handleError(error);
      }
      return true;
    });
  }
}

function isEnabled(command: HxCommand): boolean {
  return command.enabled?.() ?? true;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    (typeof value === 'object' || typeof value === 'function') &&
    value !== null &&
    typeof (value as PromiseLike<unknown>).then === 'function'
  );
}
