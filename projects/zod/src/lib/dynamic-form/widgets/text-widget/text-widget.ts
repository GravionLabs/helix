import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { HxField, HxInput } from '@gravionlabs/helix-ui';
import { HelixFieldWidgetBase } from '../widget-base';

/** Built-in widget for `text`, `email` and `password` fields. */
@Component({
  selector: 'helix-text-widget',
  standalone: true,
  imports: [FormField, HxField, HxInput],
  templateUrl: './text-widget.html',
  styleUrl: './text-widget.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelixTextWidget extends HelixFieldWidgetBase<string> {}
