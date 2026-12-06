import { HxIpcRegistry, type HxIpcCall } from './registry';

/** A command answer of the sample backend: a function of the arguments, sync or async. */
export type HxSampleAnswer = (args: Record<string, unknown> | undefined) => unknown;

export interface HxSampleBackendOptions {
  /** Command to function of its arguments. */
  readonly answers?: Record<string, HxSampleAnswer>;
  /** Command to value; every call gets a `structuredClone` of it. */
  readonly fixed?: Record<string, unknown>;
  /** Milliseconds waited before every answer. Default 0. */
  readonly delay?: number;
}

/** A command without an answer. */
export class HxUnansweredCommandError extends Error {
  override readonly name = 'HxUnansweredCommandError';

  constructor(readonly command: string) {
    super(`The sample backend has no answer for the command "${command}"`);
  }
}

/** A backend of sample answers for a browser: the three IPC tokens read from it, see `provideHxIpc`. */
export interface HxSampleBackend {
  /** Call the `HX_IPC_LISTEN` handlers of `event` with `payload`. */
  emit(event: string, payload: unknown): void;
  /** Set or replace the fixed answer of a command. */
  set(command: string, value: unknown): void;
  /** Every call, in order. */
  readonly calls: HxIpcCall[];
  /** The command of every call without an answer, in order, also when the caller swallowed the error. */
  readonly failures: string[];
  readonly invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T>;
  readonly listen: HxIpcRegistry['listen'];
  readonly channel: HxIpcRegistry['channel'];
}

/** Build a backend of sample answers; a command without an answer rejects with `HxUnansweredCommandError`. */
export function hxSampleBackend(options: HxSampleBackendOptions = {}): HxSampleBackend {
  const answers = new Map(Object.entries(options.answers ?? {}));
  const fixed = new Map(Object.entries(options.fixed ?? {}));
  const delay = options.delay ?? 0;
  const registry = new HxIpcRegistry();
  const calls: HxIpcCall[] = [];
  const failures: string[] = [];

  return {
    emit: (event, payload) => registry.emit(event, payload),
    set: (command, value) => {
      answers.delete(command);
      fixed.set(command, value);
    },
    calls,
    failures,
    listen: registry.listen,
    channel: registry.channel,
    invoke: async <T>(command: string, args?: Record<string, unknown>): Promise<T> => {
      calls.push({ command, args });
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      const answer = answers.get(command);
      if (answer) return (await answer(args)) as T;
      if (fixed.has(command)) return structuredClone(fixed.get(command)) as T;
      failures.push(command);
      throw new HxUnansweredCommandError(command);
    },
  };
}
