import { Component, signal } from '@angular/core';
import {
  cetDateFormatter,
  cetDateTimeFormatter,
  cetTimeFormatter,
  currencyFormatter,
  helixGridTheme,
  numberCellStyle,
  intlNumberFormatter,
  numberValueParser,
  type ParseNumberOptions,
} from '@gravionlabs/helix-ag-grid';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  type ColDef,
  ModuleRegistry,
  type ValueParserParams,
} from 'ag-grid-community';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

ModuleRegistry.registerModules([AllCommunityModule]);

/**
 * For quantity and discount: decimal comma, and no grouping dots, so the shown text can be typed back.
 * `numberValueParser` reads `1.250` without a comma as 1.25. A shown price such as `65,00 €` cannot be typed back:
 * the parser rejects the currency sign.
 */
const GERMAN_NUMBER = new Intl.NumberFormat('de-DE', { useGrouping: false });

interface OrderLine {
  product: string;
  quantity: number | null;
  discount: number | null;
  price: number | null;
  orderDate: string;
  pickupTime: string;
  updatedAt: string;
}

/**
 * Editable AG Grid cells with `numberValueParser` of `@gravionlabs/helix-ag-grid`, one column with `min` and `max`,
 * and its date, time and date-time formatters.
 */
@Component({
  selector: 'app-editing-demo',
  imports: [SourceTabsComponent, AgGridAngular],
  templateUrl: './editing-demo.html',
})
export class EditingDemo {
  protected readonly theme = helixGridTheme;
  /** What the parser made of the last changed input. */
  protected readonly lastInput = signal('nothing edited yet');

  protected readonly rows: OrderLine[] = [
    {
      product: 'Bamboo watch',
      quantity: 1250,
      discount: 5,
      price: 65,
      orderDate: '2026-01-12T09:00:00Z',
      pickupTime: '2026-01-14T07:30:00Z',
      updatedAt: '2026-01-12T09:14:52Z',
    },
    {
      product: 'Black watch',
      quantity: 40,
      discount: 0,
      price: 72,
      orderDate: '2026-03-03T11:00:00Z',
      pickupTime: '2026-03-05T13:00:00Z',
      updatedAt: '2026-03-04T16:02:11Z',
    },
    {
      product: 'Blue band',
      quantity: 3.5,
      discount: 12.5,
      price: 79.9,
      orderDate: '2026-06-15T10:30:00Z',
      pickupTime: '2026-06-17T15:45:00Z',
      updatedAt: '2026-06-15T22:05:37Z',
    },
  ];

  protected readonly defaultColDef: ColDef<OrderLine> = {
    sortable: true,
    resizable: true,
    flex: 1,
    minWidth: 110,
  };

  protected readonly columns: ColDef<OrderLine>[] = [
    { field: 'product', headerName: 'Product', minWidth: 140 },
    this.#numberColumn('quantity', 'Quantity', {
      valueFormatter: (params) => intlNumberFormatter(params, GERMAN_NUMBER),
    }),
    this.#numberColumn(
      'discount',
      'Discount % (0–100)',
      { valueFormatter: (params) => intlNumberFormatter(params, GERMAN_NUMBER), minWidth: 170 },
      { min: 0, max: 100 },
    ),
    this.#numberColumn('price', 'Price', { valueFormatter: currencyFormatter('EUR') }),
    { field: 'orderDate', headerName: 'Order date', valueFormatter: cetDateFormatter },
    { field: 'pickupTime', headerName: 'Pickup time', valueFormatter: cetTimeFormatter },
    {
      field: 'updatedAt',
      headerName: 'Updated at',
      minWidth: 180,
      valueFormatter: cetDateTimeFormatter,
    },
  ];

  #numberColumn(
    field: 'quantity' | 'discount' | 'price',
    headerName: string,
    colDef: ColDef<OrderLine>,
    bounds?: ParseNumberOptions,
  ): ColDef<OrderLine> {
    return {
      ...colDef,
      field,
      headerName,
      editable: true,
      // A text editor: the number editor of AG Grid does not take '1.234,56'.
      cellDataType: false,
      cellEditor: 'agTextCellEditor',
      cellStyle: numberCellStyle,
      valueParser: (params) => this.#parse(params, bounds),
    };
  }

  #parse(params: ValueParserParams, bounds?: ParseNumberOptions): number | null {
    const value = numberValueParser(params, bounds);
    const text = String(params.newValue ?? '').trim();
    // Closing the editor without typing parses the old value again: not worth a message.
    if (text !== String(params.oldValue ?? '')) {
      const outcome =
        text === ''
          ? 'cleared'
          : value === null
            ? `"${text}" rejected, the cell is now empty`
            : `"${text}" accepted as ${value}`;
      this.lastInput.set(`${params.colDef.headerName}: ${outcome}`);
    }
    return value;
  }
}
