import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
} from '@angular/core';

export type HxSplitterOrientation = 'vertical' | 'horizontal';

/**
 * A splitter between two areas that the user resizes by dragging: a gutter with a line on each side and a
 * small grip of three squares between them, which shows on hover, keyboard focus and while dragging.
 *
 * `orientation` is the one of the separator line: `vertical` (the default) sits between two areas side by
 * side and resizes a width, `horizontal` sits between two stacked areas and resizes a height. `value` is the
 * size in px of the area the splitter resizes (two-way); it is kept between `min` and `max`. By default the
 * size grows when the pointer moves right (vertical; left in RTL) or down (horizontal): set `inverse` when
 * the resized area is on the other side (a bottom panel grows when the splitter moves up).
 *
 * ```html
 * <div class="flex">
 *   <nav [style.width.px]="width()">...</nav>
 *   <hx-splitter [(value)]="width" [min]="160" [max]="480" label="Resize sidebar" />
 *   <main>...</main>
 * </div>
 * ```
 *
 * It is a `role="separator"`: drag it, or use the arrow keys along its axis (Shift for a larger step),
 * Home and End.
 */
@Component({
  selector: 'hx-splitter',
  templateUrl: './splitter.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'hx-splitter',
    role: 'separator',
    '[class.hx-splitter-vertical]': "orientation() === 'vertical'",
    '[class.hx-splitter-horizontal]': "orientation() === 'horizontal'",
    '[class.hx-splitter-dragging]': 'dragging()',
    '[class.hx-splitter-disabled]': 'disabled()',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'size()',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-disabled]': 'disabled() || null',
    '[attr.tabindex]': 'disabled() ? null : 0',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerEnd($event)',
    '(pointercancel)': 'onPointerEnd($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class HxSplitter {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly orientation = input<HxSplitterOrientation>('vertical');
  /** The size in px of the resized area (two-way). */
  readonly value = model(0);
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(Number.MAX_SAFE_INTEGER, { transform: numberAttribute });
  /** The step of an arrow key in px; Shift multiplies it by 4. */
  readonly step = input(16, { transform: numberAttribute });
  /** The accessible name. */
  readonly label = input('Resize');
  /** The resized area is after the splitter (right of it, or below it): the size grows against the pointer. */
  readonly inverse = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly size = computed(() => this.clamp(this.value()));
  protected readonly dragging = signal(false);

  private startPoint = 0;
  private startSize = 0;

  /** Set the size, clamped to the minimum and the maximum. */
  resizeTo(size: number): void {
    const next = this.clamp(size);
    if (next !== this.value()) this.value.set(next);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.disabled() || event.button > 0) return;
    this.dragging.set(true);
    this.startPoint = this.point(event);
    this.startSize = this.size();
    this.host.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.dragging()) return;
    this.resizeTo(this.startSize + this.sign() * (this.point(event) - this.startPoint));
  }

  protected onPointerEnd(event: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    this.host.releasePointerCapture?.(event.pointerId);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.disabled()) return;
    const step = this.step() * (event.shiftKey ? 4 : 1);
    const vertical = this.orientation() === 'vertical';
    // an arrow key moves the splitter in its direction; `sign()` turns that into a size change, as for the pointer
    switch (event.key) {
      case vertical ? 'ArrowLeft' : 'ArrowUp':
        this.resizeTo(this.size() - this.sign() * step);
        break;
      case vertical ? 'ArrowRight' : 'ArrowDown':
        this.resizeTo(this.size() + this.sign() * step);
        break;
      case 'Home':
        this.resizeTo(this.min());
        break;
      case 'End':
        this.resizeTo(this.max());
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /** +1 when moving the pointer to the right (or down) grows the area, -1 when it shrinks it. */
  private sign(): number {
    const flip = this.inverse() !== (this.orientation() === 'vertical' && this.rtl());
    return flip ? -1 : 1;
  }

  private point(event: PointerEvent): number {
    return this.orientation() === 'vertical' ? event.clientX : event.clientY;
  }

  private rtl(): boolean {
    return getComputedStyle(this.host).direction === 'rtl';
  }

  private clamp(size: number): number {
    return Math.min(this.max(), Math.max(this.min(), Math.round(size)));
  }
}
