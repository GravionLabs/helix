import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { HxSelectButton, HxSelectButtonOption, type HxSelectButtonSize } from './select-button';

const MODES = [
  { label: 'Static', value: 'static' },
  { label: 'Overlay', value: 'overlay' },
  { label: 'Locked', value: 'locked', disabled: true },
];

@Component({
  imports: [HxSelectButton, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <hx-select-button id="single" ariaLabel="Mode" [options]="modes" [(ngModel)]="mode" [allowEmpty]="false" />
    <hx-select-button id="optional" [options]="['A', 'B']" [(value)]="optional" />
    <hx-select-button id="multi" [options]="['x', 'y', 'z']" multiple [(ngModel)]="many" />
    <hx-select-button id="reactive" [options]="['a', 'b']" [formControl]="control" />
    <hx-select-button id="signal" [options]="['p', 'q']" [formField]="f.pick" />
  `,
})
class Host {
  modes = MODES;
  mode: string | null = 'static';
  optional = signal<unknown>(null);
  many: string[] = ['y'];
  control = new FormControl<string | null>('a');
  state = signal({ pick: 'p' });
  f = form(this.state);
}

describe('HxSelectButton', () => {
  let fixture: ComponentFixture<Host>;
  const buttons = (id: string) =>
    [...fixture.nativeElement.querySelectorAll(`#${id} button`)] as HTMLButtonElement[];
  const pressed = (id: string) =>
    buttons(id)
      .filter((b) => b.getAttribute('aria-pressed') === 'true')
      .map((b) => b.textContent?.trim());
  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await settle();
  });

  it('is a labelled group of buttons, one per option', () => {
    const group = fixture.nativeElement.querySelector('#single') as HTMLElement;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Mode');
    expect(buttons('single').map((b) => b.textContent?.trim())).toEqual([
      'Static',
      'Overlay',
      'Locked',
    ]);
    expect(pressed('single')).toEqual(['Static']);
  });

  it('chooses another option by click and writes its value', async () => {
    buttons('single')[1].click();
    await settle();
    expect(fixture.componentInstance.mode).toBe('overlay');
    expect(pressed('single')).toEqual(['Overlay']);
  });

  it('keeps the choice when allowEmpty is false, and clears it otherwise', async () => {
    buttons('single')[0].click();
    await settle();
    expect(fixture.componentInstance.mode).toBe('static');

    buttons('optional')[0].click();
    await settle();
    expect(fixture.componentInstance.optional()).toBe('A');
    buttons('optional')[0].click();
    await settle();
    expect(fixture.componentInstance.optional()).toBeNull();
  });

  it('does not choose a disabled option', async () => {
    expect(buttons('single')[2].disabled).toBe(true);
    buttons('single')[2].click();
    await settle();
    expect(fixture.componentInstance.mode).toBe('static');
  });

  it('collects several values with multiple', async () => {
    expect(pressed('multi')).toEqual(['y']);
    buttons('multi')[0].click();
    await settle();
    expect(fixture.componentInstance.many).toEqual(['y', 'x']);
    buttons('multi')[1].click();
    await settle();
    expect(fixture.componentInstance.many).toEqual(['x']);
  });

  it('works with a reactive FormControl, including disabling', async () => {
    expect(pressed('reactive')).toEqual(['a']);
    buttons('reactive')[1].click();
    expect(fixture.componentInstance.control.value).toBe('b');
    fixture.componentInstance.control.disable();
    await settle();
    expect(buttons('reactive').every((b) => b.disabled)).toBe(true);
  });

  it('works with a signal form field', async () => {
    expect(pressed('signal')).toEqual(['p']);
    buttons('signal')[1].click();
    await settle();
    expect(fixture.componentInstance.state().pick).toBe('q');
  });
});

const ALIGNMENTS = [
  { name: 'Left', id: 'l', icon: 'M1 1h8' },
  { name: 'Right', id: 'r', icon: 'M15 1h8' },
];

@Component({
  imports: [HxSelectButton, HxSelectButtonOption, FormsModule],
  template: `
    <hx-select-button
      id="icons"
      optionLabel="name"
      optionValue="id"
      [options]="options"
      [size]="size()"
      [multiple]="multiple()"
      [optionTooltip]="tooltip()"
      [(ngModel)]="picked"
    >
      <ng-template
        hxSelectButtonOption
        let-option
        let-label="label"
        let-value="value"
        let-checked="checked"
      >
        <svg
          viewBox="0 0 24 24"
          [attr.data-label]="label"
          [attr.data-value]="value"
          [attr.data-checked]="checked"
        >
          <path [attr.d]="option.icon" />
        </svg>
      </ng-template>
    </hx-select-button>
    <hx-select-button id="text" [options]="['A']" [optionTooltip]="tooltip()" />
  `,
})
class IconHost {
  options = ALIGNMENTS;
  size = signal<HxSelectButtonSize>('medium');
  multiple = signal(false);
  tooltip = signal(false);
  picked: unknown = null;
}

describe('HxSelectButton with an option template', () => {
  let fixture: ComponentFixture<IconHost>;
  const buttons = (id = 'icons') =>
    [...fixture.nativeElement.querySelectorAll(`#${id} button`)] as HTMLButtonElement[];
  const svgs = () => buttons().map((b) => b.querySelector('.hx-select-button-content > svg')!);
  const bubble = () => document.querySelector('.hx-tooltip') as HTMLElement | null;
  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(IconHost);
    await settle();
  });

  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('replaces the label with the template and passes the option, label and value', () => {
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(['', '']);
    expect(svgs().map((s) => s.querySelector('path')?.getAttribute('d'))).toEqual([
      'M1 1h8',
      'M15 1h8',
    ]);
    expect(svgs().map((s) => s.getAttribute('data-label'))).toEqual(['Left', 'Right']);
    expect(svgs().map((s) => s.getAttribute('data-value'))).toEqual(['l', 'r']);
  });

  it('names each option button with its label, and none without a template', () => {
    expect(buttons().map((b) => b.getAttribute('aria-label'))).toEqual(['Left', 'Right']);
    expect(buttons('text')[0].hasAttribute('aria-label')).toBe(false);
    expect(buttons('text')[0].textContent?.trim()).toBe('A');
  });

  it.each(['small', 'medium', 'large'] as const)(
    'renders one SVG per option and selects a single value in size %s',
    async (size) => {
      fixture.componentInstance.size.set(size);
      await settle();
      expect(svgs().every(Boolean)).toBe(true);
      buttons()[1].click();
      await settle();
      expect(fixture.componentInstance.picked).toBe('r');
      expect(svgs().map((s) => s.getAttribute('data-checked'))).toEqual(['false', 'true']);
    },
  );

  it.each(['small', 'medium', 'large'] as const)(
    'collects several values with multiple in size %s',
    async (size) => {
      fixture.componentInstance.size.set(size);
      fixture.componentInstance.multiple.set(true);
      await settle();
      expect(svgs().every(Boolean)).toBe(true);
      buttons()[0].click();
      buttons()[1].click();
      await settle();
      expect(fixture.componentInstance.picked).toEqual(['l', 'r']);
      expect(svgs().map((s) => s.getAttribute('data-checked'))).toEqual(['true', 'true']);
    },
  );

  it('shows no tooltip by default', async () => {
    buttons()[0].dispatchEvent(new Event('mouseenter'));
    buttons()[0].dispatchEvent(new Event('focusin', { bubbles: true }));
    await settle();
    expect(bubble()).toBeNull();
  });

  it.each([
    ['mouseenter', 'mouseleave'],
    ['focusin', 'focusout'],
  ])('with optionTooltip shows the label on %s', async (enter, leave) => {
    fixture.componentInstance.tooltip.set(true);
    await settle();
    // `focus()` raises `focusin`, which is what the tooltip listens to
    if (enter === 'focusin') buttons()[1].focus();
    else buttons()[1].dispatchEvent(new Event(enter));
    await settle();
    expect(bubble()?.textContent?.trim()).toBe('Right');
    if (leave === 'focusout') buttons()[1].blur();
    else buttons()[1].dispatchEvent(new Event(leave));
    await settle();
    expect(bubble()).toBeNull();
  });

  it('with optionTooltip works without a template too', async () => {
    fixture.componentInstance.tooltip.set(true);
    await settle();
    buttons('text')[0].dispatchEvent(new Event('mouseenter'));
    await settle();
    expect(bubble()?.textContent?.trim()).toBe('A');
    expect(buttons('text')[0].hasAttribute('aria-label')).toBe(false);
  });
});
