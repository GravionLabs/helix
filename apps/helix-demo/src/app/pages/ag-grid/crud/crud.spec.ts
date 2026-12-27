import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HxMessageService } from '@gravionlabs/helix-ui';
import type { GridReadyEvent } from 'ag-grid-community';
import { provideHighlightOptions } from 'ngx-highlightjs';
import type { Product } from '@/app/pages/service/product.service';
import { Crud } from './crud';

describe('Crud CSV export', () => {
  const setup = (exportDataAsCsv?: () => Promise<void>) => {
    const crud = TestBed.createComponent(Crud).componentInstance;
    const add = vi.spyOn(TestBed.inject(HxMessageService), 'add');
    if (exportDataAsCsv) {
      crud.onGridReady({ api: { exportDataAsCsv } } as unknown as GridReadyEvent<Product>);
    }
    return { crud, add };
  };

  it('exports the data columns and reports nothing on success', async () => {
    const exportDataAsCsv = vi.fn<() => Promise<void>>(() => Promise.resolve());
    const { crud, add } = setup(exportDataAsCsv);

    await crud.exportCSV();

    expect(exportDataAsCsv).toHaveBeenCalledWith({
      columnKeys: ['code', 'name', 'price', 'category'],
    });
    expect(add).not.toHaveBeenCalled();
  });

  it('shows an error message when the export is rejected', async () => {
    const { crud, add } = setup(() => Promise.reject(new Error('blocked')));

    await crud.exportCSV();

    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Export failed' }),
    );
  });

  it('does nothing before the grid is ready', async () => {
    const { crud, add } = setup();

    await crud.exportCSV();

    expect(add).not.toHaveBeenCalled();
  });
});

describe('Crud product dialog', () => {
  it('writes the chosen radio of the category group to the product', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    const fixture = TestBed.createComponent(Crud);
    // In the document, so that the dialog opens.
    document.body.append(fixture.nativeElement);
    const crud = fixture.componentInstance;
    await fixture.whenStable();
    const create = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'New',
    )!;
    create.click();
    await fixture.whenStable();

    const radio = await vi.waitFor(() => {
      const found = [
        ...document.querySelectorAll<HTMLInputElement>('[role="radiogroup"] input'),
      ].find((input) => input.closest('label')?.textContent?.trim() === 'Fitness');
      expect(found).toBeDefined();
      return found!;
    });
    radio.click();

    expect(crud.product.category).toBe('Fitness');
    fixture.destroy();
  });
});
