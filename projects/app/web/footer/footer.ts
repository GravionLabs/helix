import { SlicePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import type { HxFooterColumn } from './footer-model';

@Component({
  selector: 'hx-footer, helix-footer',
  host: { class: 'hx-footer' },
  imports: [RouterModule, SlicePipe],
  templateUrl: './footer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxFooter {
  brandName = input('Helix');
  brandUrl = input('https://gravionlabs.github.io/helix/');
  columns = input<HxFooterColumn[]>([]);
}
