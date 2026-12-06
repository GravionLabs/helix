import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The content of the lazy view of the demo; `import()` of this file creates its own chunk. */
@Component({
  selector: 'app-lazy-notes-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-view.html',
})
export class LazyNotesView {
  protected readonly text = 'Notes (loaded on first use).';
}
