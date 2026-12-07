import {
  DestroyRef,
  Injector,
  assertInInjectionContext,
  inject,
  signal,
  type Signal,
} from '@angular/core';
import { HX_IPC_LISTEN } from './ipc';

/** Options of `eventSignal`. */
export interface HxEventSignalOptions<T> {
  /** The value before the first event. Default `undefined`. */
  readonly initialValue?: T;
  /** Whose destruction stops the listener. Needed outside an injection context. */
  readonly injector?: Injector;
}

/**
 * The last payload of a backend event as a signal. It listens through `HX_IPC_LISTEN` and stops
 * when the injector is destroyed, also when that happens before the registration finished.
 * A failed registration leaves the initial value.
 */
export function eventSignal<T>(
  event: string,
  options: HxEventSignalOptions<T> = {},
): Signal<T | undefined> {
  if (!options.injector) assertInInjectionContext(eventSignal);
  const injector = options.injector ?? inject(Injector);
  const listen = injector.get(HX_IPC_LISTEN);
  const value = signal<T | undefined>(options.initialValue);

  let destroyed = false;
  let unlisten: (() => void) | undefined;
  injector.get(DestroyRef).onDestroy(() => {
    destroyed = true;
    const stop = unlisten;
    unlisten = undefined;
    stop?.();
  });

  const registration = (async () =>
    listen<T>(event, (payload) => {
      if (!destroyed) value.set(payload);
    }))();
  registration.then(
    (stop) => {
      if (destroyed) stop();
      else unlisten = stop;
    },
    () => undefined,
  );

  return value.asReadonly();
}
