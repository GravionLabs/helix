import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HX_APP_INFO } from '@gravionlabs/helix-app';
import { HxStatusVersion } from './status-version';

/** The app version with the `RC` badge on a release candidate; reads `provideHxAppInfo()`. */
@Component({
  selector: 'hx-status-app-version',
  imports: [HxStatusVersion],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-app-version.html',
})
export class HxStatusAppVersion {
  protected readonly info = inject(HX_APP_INFO);
}
