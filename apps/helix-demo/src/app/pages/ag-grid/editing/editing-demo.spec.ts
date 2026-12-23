import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AgGridAngular } from 'ag-grid-angular';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { EditingDemo } from './editing-demo';

describe('EditingDemo', () => {
  const setup = async () => {
    TestBed.configureTestingModule({
      providers: [
        // the source tabs around the page highlight their code
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    const fixture = TestBed.createComponent(EditingDemo);
    await fixture.whenStable();
    const grid = fixture.debugElement.query(By.directive(AgGridAngular))
      .componentInstance as AgGridAngular;
    const host = fixture.nativeElement as HTMLElement;

    /** Types `text` into the editor of a cell of the first row and commits it. */
    const type = async (colKey: string, text: string) => {
      grid.api.startEditingCell({ rowIndex: 0, colKey });
      const input = await vi.waitFor(() => {
        const element = host.querySelector<HTMLInputElement>('.ag-cell-inline-editing input');
        expect(element).not.toBeNull();
        return element!;
      });
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      grid.api.stopEditing();
      await fixture.whenStable();
      return {
        value: grid.api.getDisplayedRowAtIndex(0)!.data[colKey] as number | null,
        status: host.querySelector('[role="status"]')!.textContent!.trim(),
      };
    };

    /** The text a cell of the first row shows. */
    const shown = (colKey: string) =>
      host.querySelector(`[row-index="0"] [col-id="${colKey}"]`)!.textContent!.trim();

    return { type, shown };
  };

  it('keeps the quantity when the shown text is typed back', async () => {
    const { type, shown } = await setup();

    const result = await type('quantity', shown('quantity'));

    expect(result.value).toBe(1250);
  });

  it.each([
    ['quantity', '1.234,56', 1234.56],
    ['quantity', '3.14', 3.14],
    ['discount', '0', 0],
    ['discount', '100', 100],
    ['price', '7,5', 7.5],
  ])('accepts %s input "%s"', async (column, text, expected) => {
    const { type } = await setup();

    const result = await type(column, text);

    expect(result.value).toBe(expected);
    expect(result.status).toContain(`"${text}" accepted as ${expected}`);
  });

  it.each([
    ['quantity', '12abc'],
    ['quantity', '1,234.56'],
    ['price', '12 €'],
    ['discount', '-1'],
    ['discount', '100,5'],
  ])('rejects %s input "%s" and empties the cell', async (column, text) => {
    const { type } = await setup();

    const result = await type(column, text);

    expect(result.value).toBeNull();
    expect(result.status).toContain(`"${text}" rejected`);
  });

  it('reports empty input as cleared, not as rejected', async () => {
    const { type } = await setup();

    const result = await type('quantity', '');

    expect(result.value).toBeNull();
    expect(result.status).toBe('Last input: Quantity: cleared');
  });

  it('reports nothing when the value is left as it was', async () => {
    const { type } = await setup();

    const result = await type('quantity', '1250');

    expect(result.status).toBe('Last input: nothing edited yet');
  });
});
