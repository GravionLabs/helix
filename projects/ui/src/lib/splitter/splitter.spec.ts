import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HxSplitter, type HxSplitterOrientation } from './splitter';

@Component({
  imports: [HxSplitter],
  template: `<div [dir]="dir()">
    <hx-splitter
      [(value)]="value"
      [orientation]="orientation()"
      [min]="100"
      [max]="300"
      [inverse]="inverse()"
      [disabled]="disabled()"
      label="Resize area"
    />
  </div>`,
})
class Host {
  readonly value = signal(200);
  readonly orientation = signal<HxSplitterOrientation>('vertical');
  readonly inverse = signal(false);
  readonly disabled = signal(false);
  readonly dir = signal('ltr');
}

describe('HxSplitter', () => {
  const setup = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const el = fixture.nativeElement.querySelector('hx-splitter') as HTMLElement;
    const press = (key: string, shiftKey = false) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }),
      );
      fixture.detectChanges();
    };
    const pointer = (type: string, x: number, y = 0) => {
      el.dispatchEvent(
        new PointerEvent(type, {
          clientX: x,
          clientY: y,
          pointerId: 1,
          button: 0,
          bubbles: true,
          cancelable: true,
        }),
      );
      fixture.detectChanges();
    };
    return { fixture, host, el, press, pointer };
  };

  it('is a focusable separator with its range', () => {
    const { el } = setup();
    expect(el.getAttribute('role')).toBe('separator');
    expect(el.getAttribute('aria-orientation')).toBe('vertical');
    expect(el.getAttribute('aria-label')).toBe('Resize area');
    expect(el.getAttribute('aria-valuenow')).toBe('200');
    expect(el.getAttribute('aria-valuemin')).toBe('100');
    expect(el.getAttribute('aria-valuemax')).toBe('300');
    expect(el.tabIndex).toBe(0);
    expect(el.querySelectorAll('.hx-splitter-grip > i').length).toBe(3);
  });

  it('resizes with the arrow keys, Shift, Home and End, within the range', () => {
    const { host, press } = setup();
    press('ArrowRight');
    expect(host.value()).toBe(216);
    press('ArrowLeft');
    press('ArrowLeft');
    expect(host.value()).toBe(184);
    press('ArrowRight', true);
    expect(host.value()).toBe(248);
    press('End');
    expect(host.value()).toBe(300);
    press('ArrowRight');
    expect(host.value()).toBe(300);
    press('Home');
    expect(host.value()).toBe(100);
    press('ArrowLeft');
    expect(host.value()).toBe(100);
  });

  it('ignores other keys, also the arrows of the other axis', () => {
    const { host, press } = setup();
    press('a');
    press('ArrowUp');
    expect(host.value()).toBe(200);
  });

  it('resizes with the pointer and stops after the release', () => {
    const { host, el, pointer } = setup();
    pointer('pointerdown', 300);
    expect(el.classList).toContain('hx-splitter-dragging');
    pointer('pointermove', 340);
    expect(host.value()).toBe(240);
    pointer('pointermove', 2000);
    expect(host.value()).toBe(300);
    pointer('pointerup', 2000);
    expect(el.classList).not.toContain('hx-splitter-dragging');
    pointer('pointermove', 0);
    expect(host.value()).toBe(300);
  });

  it('ignores a move without a press', () => {
    const { host, pointer } = setup();
    pointer('pointermove', 500);
    expect(host.value()).toBe(200);
  });

  it('is horizontal along the Y axis, and `inverse` grows against the pointer', () => {
    const { host, fixture, el, press, pointer } = setup();
    host.orientation.set('horizontal');
    host.inverse.set(true);
    fixture.detectChanges();
    expect(el.getAttribute('aria-orientation')).toBe('horizontal');
    press('ArrowLeft');
    expect(host.value()).toBe(200);
    press('ArrowUp');
    expect(host.value()).toBe(216);
    press('ArrowDown');
    press('ArrowDown');
    expect(host.value()).toBe(184);
    pointer('pointerdown', 0, 300);
    pointer('pointermove', 0, 260);
    expect(host.value()).toBe(224);
  });

  it('follows RTL for a vertical splitter', () => {
    const { host, fixture, press, pointer } = setup();
    host.dir.set('rtl');
    fixture.detectChanges();
    press('ArrowLeft');
    expect(host.value()).toBe(216);
    press('ArrowRight');
    expect(host.value()).toBe(200);
    pointer('pointerdown', 300);
    pointer('pointermove', 260);
    expect(host.value()).toBe(240);
  });

  it('does nothing when disabled', () => {
    const { host, fixture, el, press, pointer } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(el.getAttribute('aria-disabled')).toBe('true');
    press('ArrowRight');
    pointer('pointerdown', 300);
    pointer('pointermove', 340);
    expect(host.value()).toBe(200);
  });
});
