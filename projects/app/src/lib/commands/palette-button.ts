import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HxTooltip } from '@gravionlabs/helix-ui';

/**
 * A button with the icon of the app that asks the app to open its command palette (ADR 0039). It knows no
 * registry: the app opens the palette from `activated`, so an app with a palette of its own can use it too. The
 * component ships no icon; the app gives an image (`src`) or the path data of an SVG (`iconPath`).
 *
 * ```html
 * <hx-palette-button src="assets/app-icon.svg" [shortcut]="['⌘', 'K']" (activated)="palette.open()" />
 * ```
 *
 * With `HxCommandPalette`, `activated` opens it through `HxPaletteRegistry`:
 *
 * ```ts
 * protected readonly palette = inject(HxPaletteRegistry);
 * ```
 *
 * Put it at the bottom left of the shell. Enter and Space (a click) emit `activated`. `shortcut` is shown as key
 * caps in the tooltip; the keys are not translated, and `aria-keyshortcuts` stays the app's job (`ariaShortcuts`).
 */
@Component({
  selector: 'hx-palette-button',
  imports: [HxTooltip],
  templateUrl: './palette-button.html',
  styleUrl: './palette-button.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxPaletteButton {
  /** The accessible name of the button and the text of its tooltip. */
  readonly label = input('Command palette');
  /** The address of the app icon (an image). Wins over `iconPath`. */
  readonly src = input<string | null | undefined>(undefined);
  /** The path data (`d`) of an SVG icon in a 24 × 24 box, drawn in the text color. */
  readonly iconPath = input<string | null | undefined>(undefined);
  /** The keys of the shortcut that opens the palette, one entry per key, shown in the tooltip. */
  readonly shortcut = input<readonly string[] | null | undefined>(undefined);
  /** The value of `aria-keyshortcuts`, for example `Control+K`. */
  readonly ariaShortcuts = input<string | null | undefined>(undefined);

  /** The user activated the button with a click, Enter or Space. */
  readonly activated = output<void>();

  protected onEnter(event: Event): void {
    // the native click that follows Enter would emit a second time
    event.preventDefault();
    this.activated.emit();
  }
}
