import { Injectable, signal } from '@angular/core';

/** The open state of the command palette. `hx-command-palette` shows it; shortcuts and buttons drive it. */
@Injectable({ providedIn: 'root' })
export class HxPaletteRegistry {
  private readonly openState = signal(false);
  private readonly queryState = signal('');
  private readonly openings = signal(0);

  /** Whether the palette is open. */
  readonly isOpen = this.openState.asReadonly();
  /** The text of the search field. */
  readonly query = this.queryState.asReadonly();
  /** Counts the `open()` calls; reading it makes a computed read the command conditions again. */
  readonly opened = this.openings.asReadonly();

  /** Opens the palette with `query` in the search field. */
  open(query = ''): void {
    this.queryState.set(query);
    this.openings.update((n) => n + 1);
    this.openState.set(true);
  }

  close(): void {
    this.openState.set(false);
  }

  /** Opens the closed palette and closes the open one. */
  toggle(): void {
    if (this.openState()) this.close();
    else this.open();
  }

  /** Sets the text of the search field; used by the palette while the user types. */
  setQuery(query: string): void {
    this.queryState.set(query);
  }
}
