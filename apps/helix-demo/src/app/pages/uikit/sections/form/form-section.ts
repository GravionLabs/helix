import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { email, FormField, form, minLength, required, submit } from '@angular/forms/signals';
import {
  HxAutoComplete,
  HxButton,
  HxCheckbox,
  HxDatePicker,
  HxDateTimePicker,
  HxDateTimeRangePicker,
  type HxDateTimeRangeValue,
  HxField,
  HxForm,
  HxInput,
  HxInputNumber,
  HxMultiSelect,
  HxPassword,
  HxRadio,
  HxSelect,
  HxSelectButton,
  HxSlider,
  HxSwitch,
  HxTimePicker,
} from '@gravionlabs/helix-ui';

interface Signup {
  name: string;
  email: string;
  plan: 'free' | 'pro';
  newsletter: boolean;
  darkMode: boolean;
}

/** `@gravionlabs/helix-ui` form controls, and a signal form built from them. */
@Component({
  selector: 'app-form-section',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    FormField,
    HxField,
    HxForm,
    HxInput,
    HxSelect,
    HxCheckbox,
    HxRadio,
    HxSwitch,
    HxButton,
    HxInputNumber,
    HxPassword,
    HxAutoComplete,
    HxDatePicker,
    HxDateTimePicker,
    HxTimePicker,
    HxMultiSelect,
    HxDateTimeRangePicker,
    HxSelectButton,
    HxSlider,
  ],
  templateUrl: './form-section.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './form-section.scss',
})
export class HxFormSection {
  // template-driven
  text = 'Ada Lovelace';
  note = '';
  agree = true;
  plan = 'pro';
  dark = true;

  nickname = '';

  // the reactive form
  readonly cities = ['Berlin', 'Oslo', 'Rome'];
  readonly seats = ['Window', 'Aisle'];
  /* oxlint-disable typescript/unbound-method -- Angular's validators are static functions */
  readonly profile = new FormGroup({
    fullName: new FormControl('', Validators.required),
    city: new FormControl<string | null>(null, Validators.required),
  });
  readonly booking = new FormGroup({
    guests: new FormControl<number | null>(null, Validators.required),
    password: new FormControl('', Validators.required),
    destination: new FormControl<string | null>(null, Validators.required),
    arrival: new FormControl<Date | null>(null, Validators.required),
    checkIn: new FormControl<Date | null>(null, Validators.required),
    wakeUp: new FormControl<Date | null>(null, Validators.required),
    visited: new FormControl<string[]>([], Validators.required),
    stay: new FormControl<HxDateTimeRangeValue | null>(null, Validators.required),
    theme: new FormControl<string | null>(null, Validators.required),
    volume: new FormControl(50, { nonNullable: true }),
    seat: new FormControl<string | null>(null, Validators.required),
  });
  /* oxlint-enable typescript/unbound-method */

  readonly destinations = signal<string[]>([]);

  search(query: string): void {
    const text = query.toLowerCase();
    this.destinations.set(this.cities.filter((city) => city.toLowerCase().includes(text)));
  }

  // the signal form
  readonly model = signal<Signup>({
    name: '',
    email: '',
    plan: 'free',
    newsletter: false,
    darkMode: false,
  });

  readonly signup = form(this.model, (path) => {
    required(path.name, { message: 'Name is required' });
    minLength(path.name, 3, { message: 'Name needs at least 3 characters' });
    required(path.email, { message: 'Email is required' });
    email(path.email, { message: 'Enter a valid email address' });
  });

  readonly sending = signal(false);
  readonly sent = signal<Signup | null>(null);

  async send(event: Event) {
    event.preventDefault();
    this.sent.set(null);
    await submit(this.signup, async () => {
      this.sending.set(true);
      await new Promise((resolve) => setTimeout(resolve, 800));
      this.sending.set(false);
      this.sent.set(this.model());
    });
  }
}
