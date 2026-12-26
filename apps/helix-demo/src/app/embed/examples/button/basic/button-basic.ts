import { Component, signal } from '@angular/core';
import { HxButton } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-button-basic',
  imports: [HxButton],
  templateUrl: './button-basic.html',
  styleUrl: './button-basic.scss',
})
export class ButtonBasic {
  readonly saves = signal(0);

  save() {
    this.saves.update((count) => count + 1);
  }
}
