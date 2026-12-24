import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HxTag, type HxTagSeverity } from '../tag/tag';

export type HxEnvironment = 'development' | 'testing' | 'staging' | 'production';

export type HxEnvironmentSeverity = 'info' | 'warn' | 'error' | 'success';

/** Custom environment with a free label and a severity. */
export interface HxCustomEnvironment {
  label: string;
  severity: HxEnvironmentSeverity;
}

export type HxEnvironmentValue = HxEnvironment | HxCustomEnvironment;

type Icon = HxEnvironment | 'unknown';

interface Mapped {
  severity: HxEnvironmentSeverity;
  icon: Icon | null;
  label: string;
}

const ENVIRONMENTS: Record<HxEnvironment, Mapped> = {
  development: { severity: 'success', icon: 'development', label: 'Development' },
  testing: { severity: 'info', icon: 'testing', label: 'Testing' },
  staging: { severity: 'warn', icon: 'staging', label: 'Staging' },
  production: { severity: 'error', icon: 'production', label: 'Production' },
};

const UNKNOWN: Mapped = { severity: 'info', icon: 'unknown', label: 'Unknown' };

function isKnownEnvironment(value: string): value is HxEnvironment {
  return Object.hasOwn(ENVIRONMENTS, value);
}

/**
 * Which environment the application runs in, as a pill: an `hx-tag` with an icon for the four known names, or your
 * own label and severity (without an icon). Any other string reads "Unknown".
 *
 * ```html
 * <hx-environment-badge environment="staging" />
 * <hx-environment-badge [environment]="{ label: 'Canary', severity: 'warn' }" />
 * ```
 *
 * The selector `helix-environment-badge` works as well, until `helix-shell` is gone (ADR 0041).
 */
@Component({
  selector: 'hx-environment-badge, helix-environment-badge',
  imports: [HxTag],
  templateUrl: './environment-badge.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-environment-badge' },
})
export class HxEnvironmentBadge {
  readonly environment = input.required<HxEnvironmentValue | (string & {})>();

  protected readonly mapped = computed<Mapped>(() => {
    const env = this.environment();
    if (typeof env === 'object' && env !== null) {
      return { severity: env.severity, icon: null, label: env.label };
    }
    return isKnownEnvironment(env) ? ENVIRONMENTS[env] : UNKNOWN;
  });

  protected readonly tagSeverity = computed<HxTagSeverity>(() => {
    const severity = this.mapped().severity;
    return severity === 'error' ? 'danger' : severity;
  });
}
