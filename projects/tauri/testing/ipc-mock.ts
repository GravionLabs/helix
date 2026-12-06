import type { Provider } from '@angular/core';
import {
  HX_IPC_CHANNEL,
  HX_IPC_INVOKE,
  HX_IPC_LISTEN,
  HxIpcRegistry,
  type HxIpcAnswer,
} from '@gravionlabs/helix-tauri';

/**
 * The fake IPC backend of a test: answers per command, a record of the calls, emitted events and
 * channels. A command without an answer rejects with an `HxCommandError` that names the command.
 */
export class HxIpcMock extends HxIpcRegistry {}

/** Provide `HxIpcMock` and the three IPC tokens on it. `answers` maps a command to its answer. */
export function provideHxIpcMock(answers: Record<string, HxIpcAnswer> = {}): Provider[] {
  return [
    {
      provide: HxIpcMock,
      useFactory: (): HxIpcMock => {
        const mock = new HxIpcMock();
        for (const [command, answer] of Object.entries(answers)) mock.answer(command, answer);
        return mock;
      },
    },
    {
      provide: HX_IPC_INVOKE,
      useFactory: (mock: HxIpcMock) => mock.invoke,
      deps: [HxIpcMock],
    },
    {
      provide: HX_IPC_LISTEN,
      useFactory: (mock: HxIpcMock) => mock.listen,
      deps: [HxIpcMock],
    },
    {
      provide: HX_IPC_CHANNEL,
      useFactory: (mock: HxIpcMock) => mock.channel,
      deps: [HxIpcMock],
    },
  ];
}
