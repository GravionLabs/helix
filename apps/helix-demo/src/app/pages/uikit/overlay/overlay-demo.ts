import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, type OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  HxButton,
  HxConfirmationService,
  HxConfirmDialog,
  HxConfirmPopup,
  HxDialog,
  HxDrawer,
  HxInput,
  HxKbd,
  HxMessageService,
  HxPopover,
  HxTable,
  HxToast,
  HxTooltip,
  hxShortcut,
} from '@gravionlabs/helix-ui';
import { type Product, ProductService } from '@/app/pages/service/product.service';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import { HxOverlaysSection } from '../sections/overlays/overlays-section';

@Component({
  selector: 'app-overlay-demo',
  standalone: true,
  imports: [
    SourceTabsComponent,
    HxOverlaysSection,

    CurrencyPipe,
    FormsModule,
    HxButton,
    HxInput,
    HxKbd,
    HxDialog,
    HxDrawer,
    HxPopover,
    HxConfirmDialog,
    HxConfirmPopup,
    HxTable,
    HxToast,
    HxTooltip,
  ],
  templateUrl: './overlay-demo.html',
  styleUrl: './overlay-demo.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [ProductService],
  host: { '(keydown)': 'onSearchShortcut($event)' },
})
export class OverlayDemo implements OnInit {
  readonly #productService = inject(ProductService);
  readonly #messages = inject(HxMessageService);
  readonly #confirmation = inject(HxConfirmationService);

  display = false;
  readonly products = signal<Product[]>([]);
  readonly drawer = signal<'left' | 'right' | 'top' | 'bottom' | null>(null);
  full = false;
  readonly searchShortcut = hxShortcut('Mod+K');
  readonly lorem =
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';

  ngOnInit() {
    void this.#productService
      .getProductsSmall()
      .then((products) => this.products.set(products.slice(0, 5)));
  }

  confirmPopup(event: Event) {
    this.#confirmation.confirm({
      target: event,
      message: 'Are you sure that you want to proceed?',
      icon: 'pi pi-exclamation-triangle',
      rejectLabel: 'Cancel',
      acceptLabel: 'Save',
      accept: () =>
        this.#messages.add({ severity: 'info', summary: 'Confirmed', detail: 'You have accepted' }),
      reject: () =>
        this.#messages.add({ severity: 'error', summary: 'Rejected', detail: 'You have rejected' }),
    });
  }

  /** The shortcut works while the focus is on this page; elsewhere it filters the navigation. */
  onSearchShortcut(event: KeyboardEvent) {
    if (!this.searchShortcut.matches(event)) return;
    event.preventDefault();
    event.stopPropagation();
    this.search();
  }

  search() {
    this.#messages.add({ severity: 'info', summary: 'Search', life: 3000 });
  }

  confirmDelete() {
    this.#confirmation.confirm({
      header: 'Confirmation',
      message: 'Are you sure you want to proceed?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Yes',
      rejectLabel: 'No',
      acceptSeverity: 'danger',
    });
  }

  selectProduct(popover: HxPopover, product: Product) {
    popover.hide();
    this.#messages.add({
      severity: 'info',
      summary: 'Product Selected',
      detail: product.name,
      life: 3000,
    });
  }
}
