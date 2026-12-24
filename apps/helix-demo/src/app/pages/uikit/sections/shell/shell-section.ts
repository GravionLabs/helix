import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  type HxBreadcrumbItem,
  HxButton,
  type HxColumn,
  HxDataTable,
  HxEmptyState,
  HxPageHeader,
  HxStatCard,
  HxTableEmpty,
} from '@gravionlabs/helix-ui';

/** Page header, Stat card and Empty state of `@gravionlabs/helix-ui`. */
@Component({
  selector: 'app-shell-section',
  standalone: true,
  imports: [HxEmptyState, HxPageHeader, HxStatCard, HxButton, HxDataTable, HxTableEmpty],
  templateUrl: './shell-section.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './shell-section.scss',
})
export class ShellSection {
  readonly columns: HxColumn[] = [
    { field: 'name', header: 'Name' },
    { field: 'amount', header: 'Amount', align: 'right' },
  ];
  readonly crumbs: HxBreadcrumbItem[] = [
    { label: 'Finance', routerLink: '/uikit/topbar' },
    { label: 'Invoices' },
  ];
}
