import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HxStatusVersion } from '@gravionlabs/helix-app/frame';
import { HX_APP_INFO } from './app-info';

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
