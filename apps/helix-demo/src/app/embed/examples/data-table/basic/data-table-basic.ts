import { Component } from '@angular/core';
import { type HxColumn, HxDataTable } from '@gravionlabs/helix-ui';

@Component({
  selector: 'app-data-table-basic',
  imports: [HxDataTable],
  templateUrl: './data-table-basic.html',
  styleUrl: './data-table-basic.scss',
})
export class DataTableBasic {
  readonly columns: HxColumn[] = [
    { field: 'name', header: 'Name', sortable: true },
    { field: 'category', header: 'Category', sortable: true },
    { field: 'price', header: 'Price', align: 'right', sortable: true },
  ];
  readonly products = [
    { id: 1, name: 'Bamboo Watch', category: 'Accessories', price: 65 },
    { id: 2, name: 'Black Watch', category: 'Accessories', price: 72 },
    { id: 3, name: 'Blue Band', category: 'Fitness', price: 79 },
    { id: 4, name: 'Blue T-Shirt', category: 'Clothing', price: 29 },
  ];
}
