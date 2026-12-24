import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The Helix mark in one ink (ADR 0034), the default brand icon of the nav rail. `mark.svg` is a copy of the
 * `helix-mark.svg` of helix-shell, which the Design System publishes; a test keeps the two equal.
 */
@Component({
  selector: 'hx-mark',
  host: { class: 'hx-mark' },
  templateUrl: './mark.svg',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxMark {}
