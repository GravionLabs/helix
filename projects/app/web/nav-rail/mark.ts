import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The Helix mark in one ink (ADR 0034), the default brand icon of the nav rail. The Design System publishes
 * `mark.svg` as `helix-mark.svg`.
 */
@Component({
  selector: 'hx-mark',
  host: { class: 'hx-mark' },
  templateUrl: './mark.svg',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxMark {}
