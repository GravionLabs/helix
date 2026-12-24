import { HxWebIcon } from '../../../icon/icon';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HxButton } from '@gravionlabs/helix-ui';
import { HxFloatingConfigurator } from '../../../configurator/floating-configurator';

@Component({
  selector: 'hx-error, helix-error',
  host: { class: 'hx-error' },
  imports: [HxWebIcon, HxButton, RouterModule, HxFloatingConfigurator],
  templateUrl: './error.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxError {
  title = input('Error Occured');
  message = input('Requested resource is not available.');
  buttonLabel = input('Go to Dashboard');
  buttonRoute = input('/');
}
