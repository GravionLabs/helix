import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { HxField } from '../field/field';
import { HxShortcutRecorder } from './shortcut-recorder';

@Component({
  imports: [HxShortcutRecorder, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <hx-shortcut-recorder
      id="model"
      ariaLabel="Palette"
      [ngModel]="bound()"
      (ngModelChange)="bound.set($event)"
      [allowPlain]="plain()"
      [disabled]="off()"
      (recordingChange)="changes.push($event)"
    />
    <hx-shortcut-recorder id="reactive" [formControl]="control" />
    <hx-shortcut-recorder id="signal" [formField]="f.pick" />
  `,
})
class Host {
  bound = signal<string | null>(null);
  plain = signal(false);
  off = signal(false);
  changes: boolean[] = [];
  control = new FormControl<string | null>('Mod+P');
  state = signal<{ pick: string | null }>({ pick: null });
  f = form(this.state);
}

describe('HxShortcutRecorder', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const root = document.documentElement;
  const el = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const main = (id = 'model') =>
    el(id).querySelector('.hx-shortcut-recorder-button') as HTMLButtonElement;
  const clearButton = (id = 'model') =>
    el(id).querySelector('.hx-shortcut-recorder-clear') as HTMLButtonElement | null;
  const caps = (id = 'model') =>
    [...el(id).querySelectorAll('kbd')].map((kbd) => kbd.textContent?.trim());
  const message = (id = 'model') => el(id).querySelector('.hx-shortcut-recorder-message')!;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve)); // ngModel writes in a microtask
    fixture.detectChanges();
  };
  const press = (init: KeyboardEventInit, target: HTMLElement = main()) => {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  };
  const start = async (id = 'model') => {
    main(id).click();
    await settle();
  };

  beforeEach(async () => {
    root.setAttribute('data-platform', 'linux');
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
  });
  afterEach(() => root.removeAttribute('data-platform'));

  it('shows "Not set" and no clear button without a value', () => {
    expect(main().textContent?.trim()).toBe('Not set');
    expect(clearButton()).toBeNull();
  });

  it('records Control+Shift+K as Mod+Shift+K, shows the caps and emits once', async () => {
    await start();
    expect(main().textContent?.trim()).toBe('Press a shortcut…');
    press({ key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true });
    await settle();
    expect(host.bound()).toBe('Mod+Shift+K');
    expect(caps()).toEqual(['Ctrl', 'Shift', 'K']);
    expect(host.changes).toEqual([true, false]);
    expect(main().getAttribute('aria-pressed')).toBe('false');
  });

  it('ignores a modifier alone and keeps recording', async () => {
    await start();
    press({ key: 'Control', ctrlKey: true });
    await settle();
    expect(main().getAttribute('aria-pressed')).toBe('true');
    expect(host.bound()).toBeNull();
  });

  it('clears to null, shows "Not set" and keeps the focus on the control', async () => {
    host.control.setValue('Mod+P');
    await settle();
    const clear = clearButton('reactive')!;
    clear.focus();
    clear.click();
    await settle();
    expect(host.control.value).toBeNull();
    expect(main('reactive').textContent?.trim()).toBe('Not set');
    expect(document.activeElement).toBe(main('reactive'));
  });

  it('keeps the old value on Escape and on blur and emits nothing', async () => {
    host.bound.set('Mod+K');
    await start();
    host.changes = [];
    press({ key: 'Escape' });
    await settle();
    expect(main().getAttribute('aria-pressed')).toBe('false');
    expect(host.bound()).toBe('Mod+K');

    await start();
    main().dispatchEvent(new FocusEvent('blur'));
    await settle();
    expect(main().getAttribute('aria-pressed')).toBe('false');
    expect(host.bound()).toBe('Mod+K');
    expect(host.changes).toEqual([false, true, false]);
  });

  it('a second click cancels', async () => {
    await start();
    main().click();
    await settle();
    expect(main().getAttribute('aria-pressed')).toBe('false');
  });

  it('stops the key events while recording', async () => {
    const seen = vi.fn<(event: Event) => void>();
    document.addEventListener('keydown', seen);
    await start();
    const event = press({ key: 'K', code: 'KeyK', ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(seen).not.toHaveBeenCalled();
    // idle: the key goes on
    press({ key: 'x' });
    expect(seen).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', seen);
  });

  it('does not take a plain K and says why; allowPlain takes it', async () => {
    await start();
    const event = press({ key: 'k', code: 'KeyK' });
    await settle();
    expect(event.defaultPrevented).toBe(true);
    expect(host.bound()).toBeNull();
    expect(main().getAttribute('aria-pressed')).toBe('true');
    expect(message().textContent).toBe('needs Ctrl, Alt or Cmd');
    expect(message().getAttribute('aria-live')).toBe('polite');

    host.plain.set(true);
    await settle();
    press({ key: 'k', code: 'KeyK' });
    await settle();
    expect(host.bound()).toBe('K');
  });

  it('works with reactive forms and signal forms', async () => {
    expect(caps('reactive')).toEqual(['Ctrl', 'P']);
    await start('reactive');
    press({ key: 'j', code: 'KeyJ', ctrlKey: true }, main('reactive'));
    await settle();
    expect(host.control.value).toBe('Mod+J');

    await start('signal');
    press({ key: 'F5', code: 'F5' }, main('signal'));
    await settle();
    expect(host.state().pick).toBe('F5');
    host.state.set({ pick: 'Mod+Shift+P' });
    await settle();
    expect(caps('signal')).toEqual(['Ctrl', 'Shift', 'P']);
  });

  it('writes to ngModel', async () => {
    host.bound.set('Alt+X');
    await settle();
    expect(caps()).toEqual(['Alt', 'X']);
  });

  it('blocks recording and clearing while disabled', async () => {
    host.bound.set('Mod+K');
    await settle();
    host.off.set(true);
    await settle();
    expect(main().disabled).toBe(true);
    expect(clearButton()!.disabled).toBe(true);
    main().click();
    clearButton()!.click();
    await settle();
    expect(host.bound()).toBe('Mod+K');
    expect(main().getAttribute('aria-pressed')).toBe('false');
  });

  it('names the button with the label and the shortcut, and aria-pressed while recording', async () => {
    expect(main().getAttribute('aria-label')).toBe('Palette: Not set');
    expect(main().getAttribute('aria-pressed')).toBe('false');
    host.bound.set('Mod+K');
    await settle();
    expect(main().getAttribute('aria-label')).toBe('Palette: Ctrl+K');
    await start();
    expect(main().getAttribute('aria-pressed')).toBe('true');
  });

  it('exposes the recording state as a signal', async () => {
    const recorder = fixture.debugElement.children[0].componentInstance as HxShortcutRecorder;
    expect(recorder.recording()).toBe(false);
    await start();
    expect(recorder.recording()).toBe(true);
  });

  it('adds the text named by ariaDescribedby to its description', async () => {
    const recorder = TestBed.createComponent(HxShortcutRecorder);
    recorder.componentRef.setInput('ariaDescribedby', 'why');
    await recorder.whenStable();
    const button = (recorder.nativeElement as HTMLElement).querySelector('button')!;

    expect(button.getAttribute('aria-describedby')!.split(' ')[0]).toBe('why');
  });

  it('is wired by hx-field: label as name, hint in the description', async () => {
    @Component({
      imports: [HxField, HxShortcutRecorder],
      template: `<hx-field label="Open file" hint="Pick a combination">
        <hx-shortcut-recorder />
      </hx-field>`,
    })
    class InField {}
    const inField = TestBed.createComponent(InField);
    inField.detectChanges();
    await inField.whenStable();
    inField.detectChanges();
    const button = inField.nativeElement.querySelector(
      '.hx-shortcut-recorder-button',
    ) as HTMLButtonElement;
    const label = inField.nativeElement.querySelector('label') as HTMLElement;
    expect(button.getAttribute('aria-labelledby')).toContain(label.id);
    const described = button
      .getAttribute('aria-describedby')!
      .split(' ')
      .map((id) => inField.nativeElement.querySelector(`#${id}`)?.textContent ?? '')
      .join(' ');
    expect(described).toContain('Pick a combination');
  });
});
