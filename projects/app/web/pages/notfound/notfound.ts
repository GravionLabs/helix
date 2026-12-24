import { HxWebIcon } from '../../icon/icon';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HxButton } from '@gravionlabs/helix-ui';
import { HxFloatingConfigurator } from '../../configurator/floating-configurator';

export interface HxNotfoundSuggestion {
  icon: string;
  title: string;
  description: string;
  route: string;
}

const DEFAULT_SUGGESTIONS: HxNotfoundSuggestion[] = [
  {
    icon: 'hx-svg:table',
    title: 'Frequently Asked Questions',
    description: 'Ultricies mi quis hendrerit dolor.',
    route: '/',
  },
  {
    icon: 'hx-svg:question-circle',
    title: 'Solution Center',
    description: 'Phasellus faucibus scelerisque eleifend.',
    route: '/',
  },
  {
    icon: 'hx-svg:unlock',
    title: 'Permission Manager',
    description: 'Accumsan in nisl nisi scelerisque',
    route: '/',
  },
];

@Component({
  selector: 'hx-notfound, helix-notfound',
  host: { class: 'hx-notfound' },
  imports: [HxWebIcon, RouterModule, HxFloatingConfigurator, HxButton],
  templateUrl: './notfound.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxNotfound {
  errorCode = input('404');
  title = input('Not Found');
  message = input('Requested resource is not available.');
  buttonLabel = input('Go to Dashboard');
  buttonRoute = input('/');
  suggestions = input<HxNotfoundSuggestion[]>(DEFAULT_SUGGESTIONS);
}
