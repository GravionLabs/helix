import {
  Directive,
  ElementRef,
  InjectionToken,
  inject,
  type OnDestroy,
  type OnInit,
} from '@angular/core';

/**
 * Internal: the dialog whose footer `HxDialogFooter` moves its element into. `HxDialogHost` provides it; `hx-dialog`
 * and `hx-drawer` provide `null`, because their content is projected into their own footer.
 */
export const HX_DIALOG_FOOTER_HOST = new InjectionToken<{ footer(): HTMLElement } | null>(
  'HX_DIALOG_FOOTER_HOST',
);

/** Marks the place a moved element comes from, so the footer keeps the order of the template. */
const places = new WeakMap<Element, Comment>();

/**
 * An action of a dialog footer: `hxDialogFooter` puts it at the end, `hxDialogFooterStart` into the group at the start,
 * apart from the others. In `hx-dialog` the attribute is enough (`hx-drawer` has no start group). A component opened
 * with `HxDialogService` imports this directive: it moves its element into the footer of the dialog.
 */
@Directive({ selector: '[hxDialogFooter], [hxDialogFooterStart]' })
export class HxDialogFooter implements OnInit, OnDestroy {
  readonly #host = inject(HX_DIALOG_FOOTER_HOST, { optional: true });
  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #place: Comment | undefined;

  ngOnInit(): void {
    if (!this.#host) return;
    const footer = this.#host.footer();
    const target = this.#element.hasAttribute('hxDialogFooterStart')
      ? (footer.querySelector(':scope > .hx-dialog-footer-start') as HTMLElement)
      : footer;
    const place = this.#element.ownerDocument.createComment('hxDialogFooter');
    this.#element.before(place);
    this.#place = place;
    places.set(this.#element, place);
    // a button created later (`@if`) goes in front of those that follow it in the template
    const next = Array.from(target.children).find((child) => {
      const other = places.get(child);
      return !!other && !!(place.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    target.insertBefore(this.#element, next ?? null);
  }

  ngOnDestroy(): void {
    if (!this.#place) return;
    this.#element.remove();
    this.#place.remove();
  }
}
