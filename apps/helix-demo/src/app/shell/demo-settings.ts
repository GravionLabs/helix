import { Injectable, signal } from '@angular/core';
import type { HxNavStyle } from '@gravionlabs/helix-app/web';

/** Demo-only settings shared between the shell and the pages that expose them. */
@Injectable({ providedIn: 'root' })
export class DemoSettings {
  /** How the demo menu renders in the nav rail — see HxWebLayout `navStyle`. */
  readonly navStyle = signal<HxNavStyle>('sections');
}
