import { HxWebIcon } from '../../../../icon/icon';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { HxButton } from '@gravionlabs/helix-ui';
import { HxFloatingConfigurator } from '../../../../configurator/floating-configurator';
import { HxDisclosure } from '../../../../disclosure';
import type { HxNavLink } from '../../landing-model';

const DEFAULT_NAV_LINKS: HxNavLink[] = [
  { label: 'Home', route: '/landing', fragment: 'home' },
  { label: 'Features', route: '/landing', fragment: 'features' },
  { label: 'Highlights', route: '/landing', fragment: 'highlights' },
  { label: 'Pricing', route: '/landing', fragment: 'pricing' },
];

@Component({
  selector: 'hx-topbar-widget, helix-topbar-widget',
  host: { class: 'hx-topbar-widget' },
  imports: [HxWebIcon, RouterModule, HxButton, HxDisclosure, HxFloatingConfigurator],
  templateUrl: './topbar-widget.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxTopbarWidget {
  navLinks = input<HxNavLink[]>(DEFAULT_NAV_LINKS);
  menuLabel = input('Menu');
  loginLabel = input('Login');
  loginRoute = input('/auth/login');
  registerLabel = input('Register');
  registerRoute = input('/auth/login');

  router = inject(Router);
}
