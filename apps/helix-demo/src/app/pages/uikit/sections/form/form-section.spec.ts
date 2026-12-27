import { TestBed } from '@angular/core/testing';
import { HxFormSection } from './form-section';

describe('HxFormSection', () => {
  async function setup() {
    const fixture = TestBed.createComponent(HxFormSection);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the errors of a form only after its Check button', async () => {
    const { fixture, el } = await setup();
    const check = el.querySelector<HTMLButtonElement>('form button[type="submit"]')!;
    expect(el.textContent).not.toContain('Enter your name');

    check.click();
    await fixture.whenStable();

    expect(el.textContent).toContain('Enter your name');
    expect(el.textContent).not.toContain('Enter the number of guests');
  });

  it('offers the plan of the signal form as one radio group', async () => {
    const { fixture, el } = await setup();
    const pro = el.querySelector<HTMLInputElement>('[role="radiogroup"] input[value="pro"]')!;

    pro.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.model().plan).toBe('pro');
  });
});
