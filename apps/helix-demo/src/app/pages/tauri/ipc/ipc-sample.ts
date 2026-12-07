import { InjectionToken } from '@angular/core';
import { HxCommandError, hxSampleBackend, type HxSampleBackend } from '@gravionlabs/helix-tauri';

/** The sample backend of the page, for the button that emits an event. */
export const IPC_DEMO_BACKEND = new InjectionToken<HxSampleBackend>('IPC_DEMO_BACKEND');

/** The event the page listens to. */
export const IPC_DEMO_EVENT = 'demo:tick';

/** A sample backend with one command that answers and one that fails with the code `not-found`. */
export function createIpcDemoBackend(): HxSampleBackend {
  return hxSampleBackend({
    answers: {
      greet: (args) => `Hello, ${text(args, 'name', 'world')}!`,
      'open-project': (args) => {
        throw new HxCommandError(
          'open-project',
          'not-found',
          `No project at "${text(args, 'path', '')}"`,
        );
      },
    },
  });
}

function text(args: Record<string, unknown> | undefined, key: string, fallback: string): string {
  const value = args?.[key];
  return typeof value === 'string' ? value : fallback;
}
