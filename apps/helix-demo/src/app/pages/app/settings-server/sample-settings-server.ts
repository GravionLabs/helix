import { inject, Injectable, InjectionToken } from '@angular/core';

export interface ServerSettings {
  readonly name: string;
  readonly slug: string;
  readonly retentionDays: number;
  readonly weeklyReport: boolean;
  readonly deleteProtection: boolean;
}

export type SettingKey = keyof ServerSettings;

/** What the server answers when it does not take a change: a message, and one per refused field. */
export class SettingsRefused extends Error {
  constructor(readonly fields: Partial<Record<SettingKey, string>>) {
    super('The server did not take the change.');
  }
}

/** How long the sample server takes to answer, in ms. */
export const SAMPLE_SERVER_DELAY = new InjectionToken<number>('SAMPLE_SERVER_DELAY', {
  factory: () => 700,
});

/**
 * Stands in for the server of a web app: it answers late, refuses some values, knows that the user is an editor
 * and not an owner, and reports every change, also the ones of other users.
 */
@Injectable()
export class SampleSettingsServer {
  private readonly delay = inject(SAMPLE_SERVER_DELAY);
  private readonly listeners = new Set<(values: ServerSettings) => void>();
  private values: ServerSettings = {
    name: 'Acme',
    slug: 'acme',
    retentionDays: 90,
    weeklyReport: true,
    deleteProtection: true,
  };

  /** Only an owner may change the delete protection. */
  readonly mayProtect = false;

  load(): Promise<ServerSettings> {
    return this.answer(() => this.values);
  }

  /** Stores all of `patch` or, when a field is refused, none of it. */
  save(patch: Partial<ServerSettings>): Promise<void> {
    return this.answer(() => {
      const refused: Partial<Record<SettingKey, string>> = {};
      if (patch.name?.trim() === '') refused.name = 'Enter a name.';
      if (patch.slug === 'admin') refused.slug = 'The address "admin" is reserved.';
      if ((patch.retentionDays ?? 0) > 365) {
        refused.retentionDays = 'Your plan keeps 365 days at most.';
      }
      if (patch.deleteProtection !== undefined && !this.mayProtect) {
        refused.deleteProtection = 'Only an owner can change this.';
      }
      if (Object.keys(refused).length) throw new SettingsRefused(refused);
      this.store(patch);
    });
  }

  /** Reports the values after every change; returns the function that stops it. */
  watch(listener: (values: ServerSettings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Another user renames the organization. */
  changeByOther(): void {
    this.store({ name: 'Acme Europe' });
  }

  private store(patch: Partial<ServerSettings>): void {
    this.values = { ...this.values, ...patch };
    this.listeners.forEach((listener) => listener(this.values));
  }

  private answer<T>(work: () => T): Promise<T> {
    return new Promise((resolve, reject) =>
      setTimeout(() => {
        try {
          resolve(work());
        } catch (error) {
          reject(error as Error);
        }
      }, this.delay),
    );
  }
}
