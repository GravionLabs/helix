import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { HxButton } from '@gravionlabs/helix-ui';
import { HxSettingsRegistry, HxSettingsView, type HxSettingsSection } from '@gravionlabs/helix-app';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import {
  SampleSettingsServer,
  SettingsRefused,
  type ServerSettings,
  type SettingKey,
} from './sample-settings-server';

const GROUP = 'organization';
const PAGE = 'organization-general';

/**
 * The settings view of a web app, with values from a server: loading, a refused value, a row locked for a
 * missing right and a change by someone else.
 */
@Component({
  selector: 'app-settings-server-demo',
  imports: [HxButton, HxSettingsView, SourceTabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // a registry of its own: the view shows the pages of this organization only
  providers: [HxSettingsRegistry, SampleSettingsServer],
  templateUrl: './settings-server-demo.html',
  styleUrl: './settings-server-demo.css',
})
export class SettingsServerDemo {
  private readonly server = inject(SampleSettingsServer);

  protected readonly page = signal(PAGE);
  /** `null` until the server has answered. */
  protected readonly values = signal<ServerSettings | null>(null);
  private readonly errors = signal<Partial<Record<SettingKey, string>>>({});
  /** What the form has staged; `null`: the value of the server, also after someone else changed it. */
  private readonly name = signal<string | null>(null);
  private readonly slug = signal<string | null>(null);
  private readonly dirty = computed(() => {
    const values = this.values();
    return (
      !!values &&
      ((this.name() ?? values.name) !== values.name || (this.slug() ?? values.slug) !== values.slug)
    );
  });

  constructor() {
    const registry = inject(HxSettingsRegistry);
    registry.registerGroup({ id: GROUP, title: 'Organization', order: 10 });
    registry.registerPage({
      id: PAGE,
      group: GROUP,
      title: 'General',
      sections: () => [this.identity(), this.data()],
    });
    const stop = this.server.watch((values) => this.values.set(values));
    inject(DestroyRef).onDestroy(stop);
    void this.server.load().then((values) => this.values.set(values));
  }

  protected changeByOther(): void {
    this.server.changeByOther();
  }

  /** The fields that are saved together. `set` only stages them. */
  private identity(): HxSettingsSection {
    return {
      id: 'identity',
      title: 'Identity',
      description: 'Saved together. The address "admin" is reserved.',
      form: { dirty: () => this.dirty(), save: () => this.saveIdentity() },
      items: [
        {
          id: 'name',
          kind: 'text',
          label: 'Name',
          get: () => this.name() ?? this.values()!.name,
          set: (value) => this.stage('name', this.name, value),
          error: () => this.errors().name,
        },
        {
          id: 'slug',
          kind: 'text',
          label: 'Address',
          get: () => this.slug() ?? this.values()!.slug,
          set: (value) => this.stage('slug', this.slug, value),
          error: () => this.errors().slug,
        },
      ],
    };
  }

  /** Each of these is saved at once. */
  private data(): HxSettingsSection {
    return {
      id: 'data',
      title: 'Data',
      items: [
        {
          id: 'retention',
          kind: 'number',
          label: 'Keep data for (days)',
          min: 1,
          get: () => this.values()!.retentionDays,
          set: (value) => this.store('retentionDays', value),
          error: () => this.errors().retentionDays,
        },
        {
          id: 'weekly',
          kind: 'toggle',
          label: 'Weekly report',
          get: () => this.values()!.weeklyReport,
          set: (value) => this.store('weeklyReport', value),
          error: () => this.errors().weeklyReport,
        },
        {
          id: 'protection',
          kind: 'toggle',
          label: 'Delete protection',
          get: () => this.values()!.deleteProtection,
          set: (value) => this.store('deleteProtection', value),
          disabled: () => !this.server.mayProtect,
          disabledReason: () => 'Only an owner can change this. You are an editor.',
        },
      ],
    };
  }

  private stage(key: SettingKey, draft: { set(value: string): void }, value: string): void {
    draft.set(value);
    this.setError(key, undefined);
  }

  /** Saves one value. A refusal stands at its row; the view then shows the value of the server again. */
  private async store<K extends SettingKey>(key: K, value: ServerSettings[K]): Promise<void> {
    this.setError(key, undefined);
    try {
      await this.server.save({ [key]: value });
    } catch (error) {
      if (!(error instanceof SettingsRefused)) throw error;
      this.setError(key, error.fields[key]);
    }
  }

  /** Saves the form. It throws on a refusal, so the view shows it and focuses the first refused row. */
  private async saveIdentity(): Promise<void> {
    const name = this.name();
    const slug = this.slug();
    this.setError('name', undefined);
    this.setError('slug', undefined);
    try {
      await this.server.save({
        ...(name !== null && { name }),
        ...(slug !== null && { slug }),
      });
    } catch (error) {
      if (error instanceof SettingsRefused) {
        this.errors.update((errors) => ({ ...errors, ...error.fields }));
      }
      throw error;
    }
    // what was typed while the server answered stays staged
    if (this.name() === name) this.name.set(null);
    if (this.slug() === slug) this.slug.set(null);
  }

  private setError(key: SettingKey, message: string | undefined): void {
    this.errors.update((errors) => ({ ...errors, [key]: message }));
  }
}
