import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';

/** What a click can give the focus to. */
const FOCUSABLE = 'button, a[href], input, select, textarea, summary, [tabindex]';

/** Whether `node` is `ancestor` or inside it, also across shadow roots. */
function holds(ancestor: Node, node: Node): boolean {
  let current: Node | null = node;
  while (current && current !== ancestor) {
    current = current.parentNode ?? (current as Partial<ShadowRoot>).host ?? null;
  }
  return current === ancestor;
}

/**
 * Where a dialog returns the focus. WebKit does not focus a button on a mouse click: the focus goes to the focusable
 * element around it, or to the body, so "the element that had the focus" is never the button that opened the dialog.
 * This remembers the clicked control until a key is pressed, the pointer goes down again or the focus moves.
 *
 * It listens from the moment it is created, so it is injected by what exists before the click: `hx-button`, `hx-dialog`
 * and `HxDialogService`.
 */
@Injectable({ providedIn: 'root' })
export class HxDialogOpener {
  readonly #document = inject(DOCUMENT);
  #clicked: HTMLElement | null = null;

  constructor() {
    const forget = () => {
      this.#clicked = null;
    };
    const remember = (event: Event) => {
      // `detail` is 0 for a click from the keyboard or from code, where the focus is already right
      if ((event as MouseEvent).detail === 0) return;
      const target = event
        .composedPath()
        .find((node) => (node as Partial<Element>).matches?.(FOCUSABLE));
      this.#clicked = (target as HTMLElement | undefined) ?? null;
    };
    const listeners = { mousedown: forget, keydown: forget, focusin: forget, click: remember };
    const destroyRef = inject(DestroyRef);
    for (const [type, listener] of Object.entries(listeners)) {
      this.#document.addEventListener(type, listener, true);
      destroyRef.onDestroy(() => this.#document.removeEventListener(type, listener, true));
    }
  }

  /**
   * The `restoreFocus` of a dialog that opens now: the clicked control, if the focus is where such a click leaves it
   * without focusing the control; else `true`, the element that has the focus.
   */
  restoreFocus(): HTMLElement | true {
    const clicked = this.#clicked;
    if (!clicked?.isConnected) return true;
    let focused = this.#document.activeElement;
    while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
    return !focused || focused === this.#document.body || holds(focused, clicked) ? clicked : true;
  }
}
