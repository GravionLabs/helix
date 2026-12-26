import { Component, signal } from '@angular/core';
import { HxButton, HxDialog, HxDialogFooter } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-dialog-basic',
  imports: [HxButton, HxDialog, HxDialogFooter],
  templateUrl: './dialog-basic.html',
  styleUrl: './dialog-basic.scss',
})
export class DialogBasic {
  readonly open = signal(false);
  readonly saves = signal(0);

  save() {
    this.saves.update((count) => count + 1);
    this.open.set(false);
  }
}
