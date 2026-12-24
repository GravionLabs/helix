import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HxInput } from '@gravionlabs/helix-ui';

/** Search field of the topbar. Emits the typed text on every input. */
@Component({
  selector: 'hx-search-action, helix-search-action',
  host: { class: 'hx-search-action' },
  imports: [HxInput],
  templateUrl: './search-action.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxSearchAction {
  placeholder = input('Search');
  label = input('Search');
  // oxlint-disable-next-line @angular-eslint/no-output-native -- released public output name; a rename breaks consumers
  readonly search = output<string>();
}
