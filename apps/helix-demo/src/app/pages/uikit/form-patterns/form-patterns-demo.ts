import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  HxButton,
  HxCheckbox,
  HxConfirmationService,
  HxConfirmDialog,
  HxDialog,
  HxField,
  HxForm,
  HxInput,
  HxInputGroup,
  HxInputNumber,
  HxMessageService,
  HxToast,
} from '@gravionlabs/helix-ui';
import { Validators } from '@gravionlabs/helix-ui/validators';
import { SourceTabsComponent } from '../../../shared/source-tabs/source-tabs';

/** How long the pretended clone takes. */
export const CLONE_DURATION_MS = 1500;

/** The name the profile dialog starts with. */
export const PROFILE_NAME = 'Ada Lovelace';

/** What the file dialog of the platform would answer: a browser app cannot ask for a folder path. */
export const PICKED_FOLDER = '/home/ada/Vaults';

/**
 * The reference form dialog of the UX style guide (`docs/styleguide/form-patterns.md`): each part of it
 * shows a rule of the forms and dialogs deep dives.
 */
@Component({
  selector: 'app-form-patterns-demo',
  imports: [
    SourceTabsComponent,
    ReactiveFormsModule,
    HxButton,
    HxCheckbox,
    HxConfirmDialog,
    HxDialog,
    HxField,
    HxForm,
    HxInput,
    HxInputGroup,
    HxInputNumber,
    HxToast,
  ],
  templateUrl: './form-patterns-demo.html',
  styleUrl: './form-patterns-demo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormPatternsDemo {
  readonly #confirmation = inject(HxConfirmationService);
  readonly #messages = inject(HxMessageService);

  readonly open = signal(false);
  readonly saving = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    url: ['', Validators.required('Enter a repository URL')],
    folder: ['', Validators.required('Choose a target folder')],
  });

  readonly profileOpen = signal(false);
  readonly profile = inject(FormBuilder).nonNullable.group({
    name: [PROFILE_NAME, Validators.required('Enter a name')],
  });

  /** Settings without a value of their own follow the inherited one. */
  readonly settings = inject(FormBuilder).group({
    jobs: [null as number | null],
    branch: ['release'],
    fetch: [null as boolean | null],
  });

  private readonly cloneForm = viewChild.required<HxForm>('cloneForm');
  private readonly profileForm = viewChild.required<HxForm>('profileForm');

  #timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  show(): void {
    this.#resetClone();
    this.open.set(true);
  }

  /** A desktop app opens the file dialog of the platform here. */
  browse(): void {
    const folder = this.form.controls.folder;
    folder.setValue(PICKED_FOLDER);
    // A value set in code is a change of the user here: closing would lose it.
    folder.markAsDirty();
  }

  clone(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { folder } = this.form.getRawValue();
    this.saving.set(true);
    this.#timer = setTimeout(() => {
      this.saving.set(false);
      this.#resetClone();
      this.open.set(false);
      this.#messages.add({ severity: 'success', summary: 'Vault cloned', detail: folder });
    }, CLONE_DURATION_MS);
  }

  /** The `canClose` guard of the clone dialog: Escape, the close button and Cancel all ask it. */
  readonly confirmDiscard = (): boolean | Promise<boolean> => {
    // a running clone cannot be discarded
    if (this.saving()) return false;
    return !this.form.dirty || this.#askDiscard('The vault is not cloned yet.');
  };

  async cancel(): Promise<void> {
    if (!(await this.confirmDiscard())) return;
    this.#resetClone();
    this.open.set(false);
  }

  editProfile(): void {
    this.profile.reset();
    this.profileForm().reset();
    this.profileOpen.set(true);
  }

  saveProfile(): void {
    if (this.profile.invalid) {
      this.profile.markAllAsTouched();
      return;
    }
    // setting `visible` in code does not ask the guard
    this.profileOpen.set(false);
    this.#messages.add({ severity: 'success', summary: 'Profile saved' });
  }

  readonly confirmDiscardProfile = (): boolean | Promise<boolean> =>
    !this.profile.dirty || this.#askDiscard('Your changes are not saved.');

  async cancelProfile(): Promise<void> {
    if (await this.confirmDiscardProfile()) this.profileOpen.set(false);
  }

  /** The form stays alive while the dialog is closed: its submit is forgotten with its values. */
  #resetClone(): void {
    this.form.reset();
    this.cloneForm().reset();
  }

  #askDiscard(message: string): Promise<boolean> {
    return this.#confirmation.confirmAsync({
      header: 'Discard changes',
      message,
      acceptLabel: 'Discard',
      rejectLabel: 'Keep editing',
      acceptSeverity: 'danger',
    });
  }
}
