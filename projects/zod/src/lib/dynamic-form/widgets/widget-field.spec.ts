import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { validate } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { z } from 'zod';
import { HelixDynamicForm } from '../components/dynamic-form/dynamic-form';
import { helixMeta } from '../model/helix-field-meta';
import { provideHelixDynamicForms } from '../registry/provide-helix-dynamic-forms';

@Component({
  standalone: true,
  imports: [HelixDynamicForm],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<helix-dynamic-form [schema]="schema()" [showSubmit]="false" />`,
})
class Host {
  readonly schema = signal<z.ZodObject>(z.object({}));
}

let fixture: ComponentFixture<Host>;
let root: HTMLElement;

async function settle(): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function render(shape: z.ZodRawShape): Promise<void> {
  TestBed.configureTestingModule({ imports: [Host], providers: [provideHelixDynamicForms()] });
  fixture = TestBed.createComponent(Host);
  fixture.componentInstance.schema.set(z.object(shape));
  await settle();
  root = fixture.nativeElement;
}

function formTree(): any {
  return fixture.debugElement.query(By.directive(HelixDynamicForm)).componentInstance.formTree();
}

async function touch(key: string): Promise<void> {
  formTree()[key]().markAsTouched();
  await settle();
}

/** The texts a screen reader reads with the control, in the order of `aria-describedby`. */
function description(control: Element): string[] {
  return (control.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => root.querySelector(`#${id}`)?.textContent?.trim() ?? `missing #${id}`);
}

/** Two errors at once, so that the tests see which one is shown. */
const twoErrors = (path: any) =>
  validate(path, () => [
    { kind: 'first', message: 'First message' },
    { kind: 'second', message: 'Second message' },
  ]);

const widgets: { name: string; schema: () => z.ZodType; control: string }[] = [
  { name: 'text', schema: () => z.string(), control: 'input' },
  { name: 'textarea', schema: () => z.string(), control: 'textarea' },
  { name: 'date', schema: () => z.date().nullable(), control: 'input[type="date"]' },
  { name: 'number', schema: () => z.number().nullable(), control: 'hx-input-number input' },
  { name: 'select', schema: () => z.enum(['a', 'b']), control: '.hx-select-trigger' },
  { name: 'checkbox', schema: () => z.boolean(), control: 'input[type="checkbox"]' },
  {
    name: 'union',
    schema: () => z.discriminatedUnion('kind', [z.object({ kind: z.literal('a') })]),
    control: '.hx-select-trigger',
  },
];

describe.each(widgets)('$name widget in its hx-field', ({ name, schema, control }) => {
  const meta = (label: string) => ({
    label,
    hint: 'Some hint',
    extraSchema: twoErrors,
    ...(name === 'textarea' ? { widget: 'textarea' } : {}),
  });
  const target = () => root.querySelector(control) as HTMLInputElement;
  const labelElement = () => target().labels?.[0] as HTMLLabelElement | undefined;

  it('shows label and hint and ties them to the control', async () => {
    await render({ value: helixMeta(schema(), meta('My label')) });

    expect(labelElement()?.textContent?.trim()).toBe('My label');
    expect(labelElement()?.control).toBe(target());
    expect(description(target())).toEqual(['Some hint']);
    expect(target().getAttribute('aria-invalid')).toBeNull();
    expect(root.textContent).not.toContain('First message');
  });

  it('shows the first message in place of the hint once the field was touched', async () => {
    await render({ value: helixMeta(schema(), meta('My label')) });
    await touch('value');

    expect(description(target())).toEqual(['First message']);
    expect(target().getAttribute('aria-invalid')).toBe('true');
    expect(root.textContent).not.toContain('Second message');
    expect(root.textContent).not.toContain('Some hint');
  });

  it('keeps hint and error on the control with a hidden label', async () => {
    await render({ value: helixMeta(schema(), meta('')) });

    expect(root.querySelector('.hx-field-label')).toBeNull();
    expect(description(target())).toEqual(['Some hint']);
    await touch('value');
    expect(description(target())).toEqual(['First message']);
  });
});

describe('hx-field in nested forms', () => {
  it('ties each label to the control of its own field, in objects, arrays and unions', async () => {
    const person = z.object({
      name: helixMeta(z.string().min(1, 'Name required'), { label: 'Name' }),
    });
    await render({
      owner: person,
      members: helixMeta(z.array(person), { addLabel: 'Add' }),
      account: z.discriminatedUnion('kind', [
        z.object({ kind: z.literal('company'), vatId: z.string() }),
      ]),
    });
    (root.querySelector('.helix-array-widget__add') as HTMLButtonElement).click();
    await settle();

    const names = [...root.querySelectorAll<HTMLInputElement>('input')];
    const labels = names.map((input) => input.labels?.[0]?.textContent?.trim());
    expect(labels).toEqual(['Name', 'Name', 'Vat id']);
    expect(new Set(names.map((input) => input.id)).size).toBe(3);

    formTree().members[0].name().markAsTouched();
    await settle();
    expect(names.map(description)).toEqual([[], ['Name required'], []]);
  });
});
