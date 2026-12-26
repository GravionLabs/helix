import { Component, signal } from '@angular/core';
import { HxDatePicker } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-date-picker-basic',
  imports: [HxDatePicker],
  templateUrl: './date-picker-basic.html',
  styleUrl: './date-picker-basic.scss',
})
export class DatePickerBasic {
  readonly arrival = signal<Date | Date[] | null>(null);
}
