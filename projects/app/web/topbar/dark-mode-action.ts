import { HxWebIcon } from '../icon/icon';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HxTheme } from '@gravionlabs/helix-ui';

@Component({
  selector: 'hx-dark-mode-action, helix-dark-mode-action',
  host: { class: 'hx-dark-mode-action' },
  imports: [HxWebIcon, CommonModule],
  templateUrl: './dark-mode-action.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxDarkModeAction {
  protected readonly theme = inject(HxTheme);
}
