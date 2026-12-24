import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'hx-empty, helix-empty',
  host: { class: 'hx-empty' },
  templateUrl: './empty.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxEmpty {
  title = input('Empty Page');
  description = input('Use this page to start from scratch and place your custom content.');
}
