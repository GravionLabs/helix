import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HxDisclosure } from '../disclosure';
import { HxWebIcon } from '../icon/icon';
import { HxConfigurator } from '../configurator/configurator';

@Component({
  selector: 'hx-configurator-action, helix-configurator-action',
  host: { class: 'hx-configurator-action' },
  imports: [HxDisclosure, HxConfigurator, HxWebIcon],
  templateUrl: './configurator-action.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxConfiguratorAction {
  label = input('Configure theme');
}
