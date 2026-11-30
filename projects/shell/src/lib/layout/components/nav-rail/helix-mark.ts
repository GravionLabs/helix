import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The Helix mark in one ink (ADR 0034), the default brand icon of the nav rail. `helix-mark.svg` is the one
 * source of this shape; the Design System publishes the same file.
 */
@Component({
  selector: 'helix-mark',
  templateUrl: './helix-mark.svg',
  styles: `
    :host {
      display: contents;
    }

    svg {
      flex-shrink: 0;
      width: 1.75rem;
      height: 1.75rem;
      color: var(--primary-color);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelixMark {}
