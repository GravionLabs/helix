import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HelixDynamicForm, helixMeta, provideHelixDynamicForms } from '@gravionlabs/helix-zod';
import { z } from 'zod';
import { RatingWidget } from './rating-widget';

@Component({
  imports: [HelixDynamicForm],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<helix-dynamic-form [schema]="schema" />`,
})
class Host {
  readonly schema = z.object({
    score: helixMeta(z.number().min(1, 'Please rate').nullable().default(0), {
      label: 'Overall score',
      hint: 'One to five',
      widget: 'rating',
    }),
  });
}

describe('RatingWidget', () => {
  it('names the stars with the label and describes them with hint, then error', async () => {
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [
        provideHelixDynamicForms({ widgets: [{ widget: 'rating', component: RatingWidget }] }),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();

    const root: HTMLElement = fixture.nativeElement;
    const group = root.querySelector('.hx-field-control') as HTMLElement;
    const text = (ids: string | null) => root.querySelector(`#${ids}`)?.textContent?.trim();
    expect(text(group.getAttribute('aria-labelledby'))).toBe('Overall score');
    expect(text(group.getAttribute('aria-describedby'))).toBe('One to five');
    // the field must not wire a single star: a click on its label would choose it
    expect(root.querySelector('label.hx-field-label')).toBeNull();

    const form = fixture.debugElement.query(By.directive(HelixDynamicForm)).componentInstance;
    form.formTree().score().markAsTouched();
    await settle();
    expect(text(group.getAttribute('aria-describedby'))).toBe('Please rate');
  });
});
