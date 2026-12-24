import { HxWebIcon } from '../icon/icon';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HxDisclosure } from '../disclosure';

@Component({
  selector: 'hx-mobile-menu-action, helix-mobile-menu-action',
  host: { class: 'hx-mobile-menu-action' },
  imports: [HxWebIcon, HxDisclosure],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mobile-menu-action.html',
})
export class HxMobileMenuAction {
  label = input('More actions');
}
