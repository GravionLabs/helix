import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  type OnInit,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  HxAutoComplete,
  HxButton,
  HxCheckbox,
  HxDatePicker,
  type HxDatePickerValue,
  HxFloatLabel,
  HxIconField,
  HxInput,
  HxInputGroup,
  HxInputGroupAddon,
  HxInputIcon,
  HxInputNumber,
  HxListbox,
  HxMultiSelect,
  HxRadio,
  HxRating,
  HxSelect,
  HxSelectButton,
  HxSelectButtonOption,
  HxShortcutRecorder,
  HxSlider,
  type HxSliderValue,
  HxSwitch,
  HxToggleButton,
  HxToggleButtonIcon,
} from '@gravionlabs/helix-ui';
import { CountryService } from '@/app/pages/service/country.service';
import type { Country } from '@/app/pages/service/customer.service';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';
import { HxFormSection } from '../sections/form/form-section';
import { HxInputsSection } from '../sections/inputs/inputs-section';
import { HxSelectSection } from '../sections/select/select-section';

/**
 * The main sections of the page, in page order. The `id` is the name of the component's page in
 * `docs/components`: "Open in the demo" of the docs site links to it (`apps/site/src/lib/demo-links.ts`).
 */
const SECTIONS = [
  { id: 'shortcut-recorder', label: 'Shortcut recorder' },
  { id: 'select-button', label: 'Select button' },
  { id: 'float-label', label: 'Float label' },
  { id: 'password', label: 'Password' },
  { id: 'date-picker', label: 'Date picker' },
  { id: 'date-time-picker', label: 'Date time picker' },
  { id: 'time-picker', label: 'Time picker' },
  { id: 'date-time-range-picker', label: 'Date time range picker' },
  { id: 'date-range-quick-select', label: 'Date range quick select' },
  { id: 'auto-complete', label: 'Auto complete' },
  { id: 'multi-select', label: 'Multi select' },
  { id: 'listbox', label: 'Listbox' },
  { id: 'rating', label: 'Rating' },
  { id: 'slider', label: 'Slider' },
  { id: 'toggle-button', label: 'Toggle button' },
  { id: 'icon-field', label: 'Icon field' },
  { id: 'input-group', label: 'Input group' },
  { id: 'input-number', label: 'Input number' },
  { id: 'form-controls', label: 'Form controls' },
  { id: 'select', label: 'Select' },
];

/** The input components of `@gravionlabs/helix-ui` (the colour picker, knob and tree select are not part of it). */
@Component({
  selector: 'app-input-demo',
  standalone: true,
  imports: [
    SourceTabsComponent,
    HxInputsSection,
    HxFormSection,
    HxSelectSection,

    FormsModule,
    RouterLink,
    HxInput,
    HxButton,
    HxCheckbox,
    HxRadio,
    HxSwitch,
    HxSelectButton,
    HxSelectButtonOption,
    HxShortcutRecorder,
    HxInputGroup,
    HxInputGroupAddon,
    HxIconField,
    HxInputIcon,
    HxFloatLabel,
    HxAutoComplete,
    HxInputNumber,
    HxSlider,
    HxRating,
    HxSelect,
    HxDatePicker,
    HxToggleButton,
    HxToggleButtonIcon,
    HxMultiSelect,
    HxListbox,
  ],
  templateUrl: './input-demo.html',
  styleUrl: './input-demo.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  providers: [CountryService],
})
export class InputDemo implements OnInit {
  readonly #countries = inject(CountryService);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #fragment = toSignal(inject(ActivatedRoute).fragment);

  protected readonly sections = SECTIONS;

  constructor() {
    // The router's anchor scrolling moves the window, which never scrolls here (the content panel
    // of the shell does), so the page scrolls to the section of the address itself.
    afterRenderEffect(() => this.#show(this.#fragment()));
  }

  /** A click on the link of the current address does not navigate, so it scrolls here. */
  protected jump(event: MouseEvent, id: string): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (id === this.#fragment()) this.#show(id);
  }

  #show(id: string | null | undefined): void {
    if (!SECTIONS.some((section) => section.id === id)) return;
    const section = this.#host.nativeElement.querySelector<HTMLElement>(`[id="${id}"]`);
    section?.scrollIntoView({ block: 'start' });
    section?.focus({ preventScroll: true });
  }

  floatValue = '';
  allCountries: Country[] = [];
  readonly found = signal<Country[]>([]);
  readonly pickedCountries = signal<unknown>([]);
  readonly date = signal<HxDatePickerValue>(null);
  inputNumberValue: number | null = null;
  readonly sliderValue = signal<HxSliderValue>(50);
  readonly rating = signal<number | null>(null);
  readonly shortcut = signal<string | null>('Mod+K');
  radioValue: string | null = null;
  readonly cityChecks = { Chicago: false, 'Los Angeles': false, 'New York': false };
  readonly cityNames = Object.keys(this.cityChecks) as (keyof typeof this.cityChecks)[];
  switchValue = false;

  readonly cities = [
    { name: 'New York', code: 'NY' },
    { name: 'Rome', code: 'RM' },
    { name: 'London', code: 'LDN' },
    { name: 'Istanbul', code: 'IST' },
    { name: 'Paris', code: 'PRS' },
  ];
  listboxValue: string | null = null;
  selectValue: string | null = null;

  readonly countries: Country[] = [
    { name: 'Australia', code: 'AU' },
    { name: 'Brazil', code: 'BR' },
    { name: 'China', code: 'CN' },
    { name: 'Egypt', code: 'EG' },
    { name: 'France', code: 'FR' },
    { name: 'Germany', code: 'DE' },
    { name: 'India', code: 'IN' },
    { name: 'Japan', code: 'JP' },
    { name: 'Spain', code: 'ES' },
    { name: 'United States', code: 'US' },
  ];
  multiselectSelected: string[] = [];

  toggleValue = false;
  readonly muted = signal(false);
  readonly selectButtonValues = ['Option 1', 'Option 2', 'Option 3'];
  selectButtonValue: string | null = null;
  readonly alignments = [
    { label: 'Align left', value: 'left', icon: 'M3 6h18M3 12h12M3 18h15' },
    { label: 'Align center', value: 'center', icon: 'M3 6h18M6 12h12M5 18h14' },
    { label: 'Align right', value: 'right', icon: 'M3 6h18M9 12h12M6 18h15' },
  ];
  alignment = 'left';
  inputGroupValue = false;

  ngOnInit() {
    void this.#countries.getCountries().then((countries) => {
      this.allCountries = countries;
    });
  }

  filterCountry(query: string) {
    this.found.set(
      this.allCountries.filter((c) => c.name?.toLowerCase().startsWith(query.toLowerCase())),
    );
  }
}
