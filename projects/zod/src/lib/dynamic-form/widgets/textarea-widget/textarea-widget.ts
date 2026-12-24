import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { HxField, HxInput } from '@gravionlabs/helix-ui';
import { HelixFieldWidgetBase } from '../widget-base';

/** Built-in widget for multiline text (`widget: 'textarea'`). */
@Component({
  selector: 'helix-textarea-widget',
  standalone: true,
  imports: [FormField, HxField, HxInput],
  templateUrl: './textarea-widget.html',
  styleUrl: './textarea-widget.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelixTextareaWidget extends HelixFieldWidgetBase<string> {}
