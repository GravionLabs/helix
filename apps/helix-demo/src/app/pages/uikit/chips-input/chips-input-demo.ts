import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { HxChipsInput, HxField } from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** A list of short free texts, here the labels of an issue. */
@Component({
  selector: 'app-chips-input-demo',
  standalone: true,
  imports: [SourceTabsComponent, HxChipsInput, HxField, ReactiveFormsModule],
  templateUrl: './chips-input-demo.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ChipsInputDemo {
  readonly suggestions = ['bug', 'feature', 'design', 'docs', 'question'];
  // oxlint-disable-next-line typescript/unbound-method -- a static validator function
  readonly labels = new FormControl<string[]>(['bug'], Validators.required);
}
