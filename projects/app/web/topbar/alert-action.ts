import { HxWebIcon } from '../icon/icon';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { RouterModule } from '@angular/router';

export interface HxAlertItem {
  id: string;
  label: string;
  severity: string;
  route?: string;
}

@Component({
  selector: 'hx-alert-action, helix-alert-action',
  host: { class: 'hx-alert-action' },
  imports: [HxWebIcon, RouterModule],
  templateUrl: './alert-action.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxAlertAction {
  count = input.required<number>();
  alerts = input<HxAlertItem[]>();
  protected open = signal(false);
}
