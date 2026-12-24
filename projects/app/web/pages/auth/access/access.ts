import { HxWebIcon } from '../../../icon/icon';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HxButton } from '@gravionlabs/helix-ui';
import { HxFloatingConfigurator } from '../../../configurator/floating-configurator';

@Component({
  selector: 'hx-access, helix-access',
  host: { class: 'hx-access' },
  imports: [HxWebIcon, HxButton, RouterModule, HxFloatingConfigurator],
  templateUrl: './access.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxAccess {
  title = input('Access Denied');
  message = input('You do not have the necessary permisions. Please contact admins.');
  buttonLabel = input('Go to Dashboard');
  buttonRoute = input('/');
}
