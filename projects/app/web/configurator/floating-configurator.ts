import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HxButton, HxTheme } from '@gravionlabs/helix-ui';
import { HxDisclosure } from '../disclosure';
import { HxWebIcon } from '../icon/icon';
import { HxConfigurator } from './configurator';

@Component({
  selector: 'hx-floating-configurator, helix-floating-configurator',
  host: { class: 'hx-floating-configurator' },
  imports: [HxButton, HxDisclosure, HxConfigurator, HxWebIcon],
  templateUrl: './floating-configurator.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxFloatingConfigurator {
  private readonly theme = inject(HxTheme);

  float = input<boolean>(true);
  darkModeLabel = input('Toggle dark mode');
  configuratorLabel = input('Configure theme');

  isDarkTheme = computed(() => this.theme.dark());

  toggleDarkMode() {
    this.theme.toggleDark();
  }
}
