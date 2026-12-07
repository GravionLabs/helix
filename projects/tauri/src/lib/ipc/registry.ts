import { HxCommandError, toCommandError } from './command-error';
import type { HxIpcChannel } from './ipc';

/** A channel of the registry: the command handler sends on it, `onMessage` of the opener gets it. */
export interface HxIpcRegistryChannel<T> extends HxIpcChannel<T> {
  send(message: T): void;
}

/** What a command answers with: a value, or a function of the arguments (may return a promise or throw). */
export type HxIpcAnswer = unknown;

/** One call of a command. */
export interface HxIpcCall {
  readonly command: string;
  readonly args: Record<string, unknown> | undefined;
}

/** The error shape `HxIpcRegistry.fail` accepts. */
export interface HxIpcFailure {
  readonly code: string;
  readonly message: string;
  readonly detail?: unknown;
}

/**
 * Answers, call record, listeners and channels of a fake IPC backend, without Angular. Internal: tests
 * use `HxIpcMock` of the testing entry, which extends it.
 */
export class HxIpcRegistry {
  private readonly answers = new Map<string, HxIpcAnswer>();
  private log: HxIpcCall[] = [];
  private readonly handlers = new Map<string, Set<(payload: never) => void>>();
  private nextChannelId = 1;

  /** Set the answer of a command. A function gets the arguments. */
  answer(command: string, valueOrFn: HxIpcAnswer): void {
    this.answers.set(command, valueOrFn);
  }

  /** Make a command reject with an `HxCommandError`. */
  fail(command: string, error: HxIpcFailure | string): void {
    this.answers.set(command, () => {
      throw error;
    });
  }

  /** The arguments of every call of `command`, in order. */
  calls(command: string): (Record<string, unknown> | undefined)[] {
    return this.log.filter((call) => call.command === command).map((call) => call.args);
  }

  /** Every called command, in order of the first call. */
  commands(): string[] {
    return [...new Set(this.log.map((call) => call.command))];
  }

  /** Call the handlers registered for `event`. */
  emit(event: string, payload: unknown): void {
    for (const handler of Array.from(this.handlers.get(event) ?? [])) {
      (handler as (payload: unknown) => void)(payload);
    }
  }

  /** The number of handlers registered for `event`. */
  listeners(event: string): number {
    return this.handlers.get(event)?.size ?? 0;
  }

  /** Clear answers, calls and listeners. */
  reset(): void {
    this.answers.clear();
    this.log = [];
    this.handlers.clear();
  }

  /** The implementation of `HX_IPC_INVOKE`. */
  readonly invoke = async <T>(command: string, args?: Record<string, unknown>): Promise<T> => {
    this.log.push({ command, args });
    if (!this.answers.has(command)) {
      throw new HxCommandError(command, 'no-answer', `No answer for the command "${command}"`);
    }
    const answer = this.answers.get(command);
    try {
      return (await (typeof answer === 'function' ? answer(args) : answer)) as T;
    } catch (reason) {
      throw reason instanceof HxCommandError ? reason : toCommandError(command, reason);
    }
  };

  /** The implementation of `HX_IPC_LISTEN`. */
  readonly listen = async <T>(
    event: string,
    handler: (payload: T) => void,
  ): Promise<() => void> => {
    const set = this.handlers.get(event) ?? new Set();
    set.add(handler);
    this.handlers.set(event, set);
    return () => {
      set.delete(handler);
    };
  };

  /** The implementation of `HX_IPC_CHANNEL`. */
  readonly channel = async <T>(
    onMessage: (message: T) => void,
  ): Promise<HxIpcRegistryChannel<T>> => ({
    id: this.nextChannelId++,
    send: (message) => onMessage(message),
  });
}
