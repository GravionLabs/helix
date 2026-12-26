import { DOCUMENT, NgComponentOutlet } from '@angular/common';
import { Component, computed, DestroyRef, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { HxTheme } from '@gravionlabs/helix-ui';
import { EXAMPLES } from './examples';
import { followPageTheme } from './follow-page-theme';

/**
 * One example without the shell, chosen by `?example=`: the content of a frame on the documentation site.
 * The theme it takes from that page is not remembered: the demo's theme has no storage key, and the stored
 * settings of the demo are not written.
 */
@Component({
  selector: 'app-embed',
  imports: [NgComponentOutlet],
  templateUrl: './embed.html',
  styleUrl: './embed.scss',
})
export class Embed {
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  protected readonly name = computed(() => this.params().get('example') ?? '');
  protected readonly example = computed(() =>
    Object.hasOwn(EXAMPLES, this.name()) ? EXAMPLES[this.name()] : null,
  );

  constructor() {
    const theme = inject(HxTheme);
    const view = inject(DOCUMENT).defaultView;
    if (view) {
      inject(DestroyRef).onDestroy(followPageTheme(view, (dark) => theme.setDark(dark)));
    }
  }
}
