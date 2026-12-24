import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A version with an optional channel badge (`RC`): the app version as `v1.4.0`, or with `label` a version of
 * another part as `API: 3.0.1`, its value as written.
 */
@Component({
  selector: 'hx-status-version',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-status-version' },
  templateUrl: './status-version.html',
})
export class HxStatusVersion {
  readonly version = input.required<string>();
  /** What the version is of, such as `API`; without it the version reads `v<version>`. */
  readonly label = input<string | null>(null);
  /** A channel badge such as `RC` or `beta`; none for a stable release. */
  readonly channel = input<string | null>(null);
}
