import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  type HxBreadcrumbItem,
  HxButton,
  HxEmptyState,
  HxEnvironmentBadge,
  HxPageHeader,
  HxStatCard,
} from '@gravionlabs/helix-ui';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** `@gravionlabs/helix-ui` page parts: page header, stat card, empty state, environment badge. */
@Component({
  selector: 'app-page-parts-demo',
  imports: [
    SourceTabsComponent,
    HxButton,
    HxEmptyState,
    HxEnvironmentBadge,
    HxPageHeader,
    HxStatCard,
  ],
  templateUrl: './page-parts-demo.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagePartsDemo {
  readonly crumbs: HxBreadcrumbItem[] = [{ label: 'Finance' }, { label: 'Invoices' }];
  readonly home: HxBreadcrumbItem = { icon: 'pi pi-home', routerLink: '/' };
  readonly currency: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };
}
