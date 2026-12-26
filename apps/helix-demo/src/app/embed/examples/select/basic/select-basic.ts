import { Component, signal } from '@angular/core';
import { HxSelect } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-select-basic',
  imports: [HxSelect],
  templateUrl: './select-basic.html',
  styleUrl: './select-basic.scss',
})
export class SelectBasic {
  readonly cities = [
    { name: 'London', code: 'LDN' },
    { name: 'Istanbul', code: 'IST' },
    { name: 'New York', code: 'NY' },
    { name: 'Paris', code: 'PRS' },
    { name: 'Rome', code: 'RM' },
  ];
  readonly city = signal<unknown>(null);
}
