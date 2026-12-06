/** A failed command. The default `HX_IPC_INVOKE` rejects with nothing else. */
export class HxCommandError extends Error {
  override readonly name = 'HxCommandError';

  constructor(
    /** The command that failed. */
    readonly command: string,
    /** The code the command sent, `unknown` when it sent none. */
    readonly code: string,
    message: string,
    /** What the command sent besides code and message. */
    readonly detail?: unknown,
  ) {
    super(message);
  }
}

/** Whether `value` is a failed command. */
export function isHxCommandError(value: unknown): value is HxCommandError {
  return value instanceof HxCommandError;
}

/** The error for what `invoke` rejected with; the wire shape is in `command-error.fixture.json`. */
export function toCommandError(command: string, reason: unknown): HxCommandError {
  if (typeof reason === 'string') return new HxCommandError(command, 'unknown', reason);
  if (isWireError(reason)) {
    return new HxCommandError(command, reason.code, reason.message, reason.detail);
  }
  const message = reason instanceof Error ? reason.message : `The command "${command}" failed`;
  return new HxCommandError(command, 'unknown', message, reason);
}

function isWireError(value: unknown): value is { code: string; message: string; detail?: unknown } {
  if (typeof value !== 'object' || value === null || value instanceof Error) return false;
  const { code, message } = value as Record<'code' | 'message', unknown>;
  return typeof code === 'string' && typeof message === 'string';
}
