import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { nextId } from '../internal/ids';
import { HxKbd } from '../kbd/kbd';

export type HxTooltipPosition = 'top' | 'right' | 'bottom' | 'left';
export type HxTooltipEvent = 'hover' | 'focus' | 'both';

/** The bubble. Created by the directive in a CDK overlay. */
@Component({
  selector: 'hx-tooltip-bubble',
  imports: [HxKbd],
  templateUrl: './tooltip.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hx-tooltip', role: 'tooltip', '[id]': 'id' },
})
export class HxTooltipBubble {
  readonly text = signal('');
  readonly shortcut = signal<readonly string[]>([]);
  id = '';
}

const POSITIONS = {
  top: { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom' },
  bottom: { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top' },
  left: { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center' },
  right: { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center' },
} as const;

/** Where to flip to when the preferred side does not fit. */
const OPPOSITE: Record<HxTooltipPosition, HxTooltipPosition> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

/**
 * A short text that explains an element, shown on hover and/or keyboard focus (CDK overlay, `role="tooltip"`,
 * `aria-describedby` on the host, next to the ids the host has). Escape closes it. It is a hint, not a place for essential information.
 *
 * ```html
 * <button hx-button iconOnly aria-label="Add" hx-tooltip="Add item" hxTooltipPosition="right">+</button>
 * ```
 *
 * `hxTooltipShortcut` adds key caps (`<hx-kbd>`) after the text. Put `aria-keyshortcuts` on the host yourself.
 */
@Directive({
  selector: '[hx-tooltip]',
  host: {
    '(mouseenter)': 'onEnter("hover")',
    '(mouseleave)': 'onLeave("hover")',
    '(focusin)': 'onEnter("focus")',
    '(focusout)': 'onLeave("focus")',
    '(keydown.escape)': 'hide()',
    '(click)': 'hide()',
  },
})
export class HxTooltip {
  readonly #overlay = inject(Overlay);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The text. Empty or null shows nothing. */
  readonly text = input<string | null | undefined>('', { alias: 'hx-tooltip' });
  // The inputs carry the directive's prefix in templates (released API) and short names in the class.
  /* oxlint-disable @angular-eslint/no-input-rename */
  readonly position = input<HxTooltipPosition>('top', { alias: 'hxTooltipPosition' });
  readonly event = input<HxTooltipEvent>('both', { alias: 'hxTooltipEvent' });
  readonly disabled = input(false, { alias: 'hxTooltipDisabled' });
  /** A keyboard shortcut shown as key caps after the text, one entry per key. Not translated. */
  readonly shortcut = input<readonly string[] | null | undefined>(undefined, {
    alias: 'hxTooltipShortcut',
  });
  /** Milliseconds before it appears. */
  readonly showDelay = input(0, { alias: 'hxTooltipShowDelay' });
  /**
   * Opens only while the host text is cut off by an ellipsis (`scrollWidth > clientWidth`). Measured when the
   * tooltip is about to open, not on resize. For file names, tab labels and sidebar rows.
   */
  readonly whenTruncated = input(false, {
    alias: 'hxTooltipWhenTruncated',
    transform: booleanAttribute,
  });
  /* oxlint-enable @angular-eslint/no-input-rename */

  protected readonly bubbleId = nextId('hx-tooltip');
  #ref: OverlayRef | null = null;
  #bubble: HxTooltipBubble | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dispose());
    // keep a visible bubble in sync with the inputs, and drop it when it has nothing to say
    effect(() => {
      const text = this.text();
      if (this.disabled() || !text) this.hide();
      else if (this.#bubble) this.#bubble.text.set(text);
      const shortcut = this.shortcut() ?? [];
      this.#bubble?.shortcut.set(shortcut);
      this.position();
      this.#ref?.updatePositionStrategy(this.#strategy());
    });
  }

  protected onEnter(source: 'hover' | 'focus'): void {
    const event = this.event();
    if (event !== 'both' && event !== source) return;
    this.show();
  }

  protected onLeave(source: 'hover' | 'focus'): void {
    const event = this.event();
    if (event !== 'both' && event !== source) return;
    this.hide();
  }

  #strategy() {
    const preferred = this.position();
    const margin = 4;
    const offset = (p: HxTooltipPosition) =>
      p === 'top'
        ? { offsetY: -margin }
        : p === 'bottom'
          ? { offsetY: margin }
          : p === 'left'
            ? { offsetX: -margin }
            : { offsetX: margin };
    return this.#overlay
      .position()
      .flexibleConnectedTo(this.#host)
      .withPositions(
        [preferred, OPPOSITE[preferred]].map((p) => ({ ...POSITIONS[p], ...offset(p) })),
      )
      .withPush(true);
  }

  show(): void {
    const text = this.text();
    if (this.disabled() || !text || this.#ref) return;
    clearTimeout(this.#timer);
    const delay = this.showDelay();
    if (delay > 0) this.#timer = setTimeout(() => this.#create(text), delay);
    else this.#create(text);
  }

  #create(text: string): void {
    if (this.#ref) return;
    const host = this.#host.nativeElement;
    if (this.whenTruncated() && host.scrollWidth <= host.clientWidth) return;
    this.#ref = this.#overlay.create({
      positionStrategy: this.#strategy(),
      scrollStrategy: this.#overlay.scrollStrategies.close(),
      panelClass: 'hx-tooltip-overlay',
    });
    const bubble = this.#ref.attach(new ComponentPortal(HxTooltipBubble));
    bubble.instance.id = this.bubbleId;
    bubble.instance.text.set(text);
    bubble.instance.shortcut.set(this.shortcut() ?? []);
    this.#bubble = bubble.instance;
    this.#describe(true);
  }

  hide(): void {
    clearTimeout(this.#timer);
    this.dispose();
  }

  private dispose(): void {
    clearTimeout(this.#timer);
    this.#ref?.dispose();
    this.#ref = null;
    this.#bubble = null;
    this.#describe(false);
  }

  /** Adds or removes the bubble in `aria-describedby` and keeps the other ids of the host. */
  #describe(shown: boolean): void {
    const host = this.#host.nativeElement;
    const ids = (host.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter((id) => id && id !== this.bubbleId);
    if (shown) ids.push(this.bubbleId);
    if (ids.length) host.setAttribute('aria-describedby', ids.join(' '));
    else host.removeAttribute('aria-describedby');
  }
}
