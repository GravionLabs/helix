import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  type ConnectedPosition,
} from '@angular/cdk/overlay';
import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  Injector,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { FormValueControl } from '@angular/forms/signals';
import { HxChip } from '../chip/chip';
import { HX_FIELD } from '../internal/field/context';
import { nextId } from '../internal/ids';

/** What separates two entries in typed or pasted text. */
const SEPARATORS = /[,\r\n]+/;

/**
 * A field for a list of short free texts, such as labels or tags: each entry is shown as an `hx-chip`, the value is a
 * `string[]`.
 *
 * ```html
 * <hx-field label="Labels">
 *   <hx-chips-input [suggestions]="known" [maxEntries]="10" formControlName="labels" />
 * </hx-field>
 * ```
 *
 * Enter, a comma and leaving the text field add the text; pasted text with commas or line breaks adds several. Spaces
 * around an entry are cut; empty entries and doubles are not added. An entry is removed with its button, or with
 * Backspace in the empty field: the first press marks the last entry, the second removes it. `suggestions` are offered
 * while the user types, free text stays possible. What is added, removed or refused is announced in a polite live
 * region. It works with `ngModel`, reactive forms and signal forms (`[formField]`); give it a `<label for>` (with
 * `inputId`) or an `ariaLabel`, or put it in an `hx-field`.
 */
@Component({
  selector: 'hx-chips-input',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, HxChip],
  templateUrl: './chips-input.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HxChipsInput), multi: true },
  ],
  host: {
    class: 'hx-chips-input',
    '[class.hx-chips-input-fluid]': 'fluid()',
    '[class.hx-chips-input-disabled]': 'isDisabled()',
    '[class.hx-chips-input-readonly]': 'readonly()',
    '[class.hx-chips-input-invalid]': 'showsInvalid()',
    '[class.hx-filled]': 'filled()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class HxChipsInput implements ControlValueAccessor, FormValueControl<string[]> {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Shown in the text field while there are no entries. */
  readonly placeholder = input('');
  /** Texts offered while the user types; entries that are already there are left out. */
  readonly suggestions = input<readonly string[]>([]);
  /** The most entries the user can add; without it there is no limit. */
  readonly maxEntries = input<number | undefined>();
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The `id` of the text field, for a `<label for>`. */
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>();
  readonly ariaLabelledby = input<string>();
  /** The `id` of a text that describes the field. */
  readonly ariaDescribedby = input<string | null>();
  /** The name of the list of suggestions. */
  readonly suggestionsLabel = input('Suggestions');
  /** The name of the list of entries. */
  readonly entriesLabel = input('Entries');
  /** The name of a remove button; `{0}` is the entry. */
  readonly removeLabel = input('Remove {0}');
  /** Announced after adding; `{0}` is the entry. */
  readonly addedMessage = input('{0} added');
  /** Announced after removing; `{0}` is the entry. */
  readonly removedMessage = input('{0} removed');
  /** Announced when a text is already there; `{0}` is the entry. */
  readonly duplicateMessage = input('{0} is already in the list');
  /** Announced when `maxEntries` is reached and a text is refused; `{0}` is the limit. */
  readonly maxMessage = input('No more than {0} entries');
  /** Announced when Backspace marked an entry; `{0}` is the entry. */
  readonly markedMessage = input('Press Backspace again to remove {0}');
  /** Announced when the suggestions open or change; `{0}` is their number. */
  readonly suggestionsMessage = input('Suggestions: {0}');

  // The signal-forms contract (FormValueControl): value, disabled, readonly, invalid, touch.
  readonly value = model<string[]>([]);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The entries are shown but cannot be added or removed; the field stays focusable. */
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  /** The surrounding `hx-field`, when this is the control it wires. */
  readonly #field = inject(HX_FIELD, { optional: true });
  protected readonly field = computed(() =>
    this.#field?.control() === this.#host.nativeElement ? this.#field : null,
  );
  // inside a field the control shows as invalid with it (once touched), not as soon as the value is invalid
  protected readonly showsInvalid = computed(() => this.field()?.invalid() ?? this.invalid());
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.field()?.describedBy()].filter(Boolean).join(' ') || null,
  );

  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('inputRef');
  readonly #cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.#cvaDisabled());
  readonly #locked = computed(() => this.isDisabled() || this.readonly());

  protected readonly entries = computed(() => this.value() ?? []);
  /** The text in the field that is not an entry yet. */
  protected readonly text = signal('');
  protected readonly filled = computed(() => this.entries().length > 0 || this.text() !== '');
  /** Whether Backspace marked the last entry. */
  protected readonly marked = signal(false);
  protected readonly message = signal('');

  readonly #wantsSuggestions = signal(false);
  protected readonly active = signal(-1);
  protected readonly panelWidth = signal(0);
  protected readonly panelId = nextId('hx-chips-input-panel');
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 2 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -2 },
  ];

  protected readonly matches = computed(() => {
    const query = this.text().trim().toLowerCase();
    const taken = new Set(this.entries());
    const max = this.maxEntries();
    if (max !== undefined && this.entries().length >= max) return [];
    return [...new Set(this.suggestions().map((s) => s.trim()))].filter(
      (s) => s && !taken.has(s) && s.toLowerCase().includes(query),
    );
  });

  protected readonly open = computed(
    () => this.#wantsSuggestions() && !this.#locked() && this.matches().length > 0,
  );

  protected readonly activeId = computed(() =>
    this.open() && this.active() >= 0 && this.active() < this.matches().length
      ? this.optionId(this.active())
      : null,
  );

  protected readonly suggestionStatus = computed(() =>
    this.open() ? this.#fill(this.suggestionsMessage(), String(this.matches().length)) : '',
  );

  #onChange: (value: string[]) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: string[] | null): void {
    this.value.set(value ?? []);
    // only the signal: a form writes before the view exists
    this.text.set('');
    this.marked.set(false);
  }
  registerOnChange(fn: (value: string[]) => void): void {
    this.#onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.#cvaDisabled.set(disabled);
  }

  /** Focuses the text field (signal forms call this to focus the control). */
  focus(options?: FocusOptions): void {
    this.inputRef().nativeElement.focus(options);
  }

  protected optionId(index: number): string {
    return `${this.panelId}-${index}`;
  }

  protected removeName(entry: string): string {
    return this.#fill(this.removeLabel(), entry);
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.marked.set(false);
    this.active.set(-1);
    // a text the input method is still composing is not split
    const composing = (event as InputEvent).isComposing;
    const full = this.entries().length >= (this.maxEntries() ?? Number.POSITIVE_INFINITY);
    if (full && (event as InputEvent).data === ',') {
      this.#announce(this.#fill(this.maxMessage(), String(this.maxEntries())));
    }
    // a full list leaves the text as typed, so that it can be corrected
    if (!composing && !full && SEPARATORS.test(text)) {
      const parts = text.split(SEPARATORS);
      const rest = parts.pop()!;
      const refused = this.#add(parts);
      this.#setText([...refused, rest.trimStart()].join(', '));
    } else {
      this.text.set(text);
    }
    if (this.text().trim()) this.#showSuggestions();
    else this.#wantsSuggestions.set(false);
  }

  protected onPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text') ?? '';
    // without a separator the browser inserts the text as usual
    if (this.#locked() || !SEPARATORS.test(pasted)) return;
    event.preventDefault();
    const field = this.inputRef().nativeElement;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    const text = field.value.slice(0, start) + pasted + field.value.slice(end);
    this.marked.set(false);
    this.#setText(this.#add(text.split(SEPARATORS)).join(', '));
    this.#wantsSuggestions.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // the keys belong to the input method while it composes
    if (event.isComposing) return;
    if (event.key !== 'Backspace') this.marked.set(false);
    switch (event.key) {
      case 'Enter': {
        const suggestion = this.open() ? this.matches()[this.active()] : undefined;
        if (suggestion !== undefined) {
          event.preventDefault();
          this.choose(suggestion);
        } else if (this.text() !== '' && !this.#locked()) {
          // with an empty field Enter keeps its meaning, such as submitting the form
          event.preventDefault();
          this.#addText();
        }
        break;
      }
      case 'Backspace':
        this.#onBackspace(event);
        break;
      case 'ArrowDown':
      case 'ArrowUp': {
        if (this.#locked() || this.matches().length === 0) return;
        event.preventDefault();
        const count = this.matches().length;
        if (!this.open()) {
          this.#showSuggestions();
          this.#moveTo(event.key === 'ArrowDown' ? 0 : count - 1);
          return;
        }
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const from = this.active() < 0 && step < 0 ? 0 : this.active();
        this.#moveTo((from + step + count) % count);
        break;
      }
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          // a surrounding dialog stays open
          event.stopPropagation();
          this.#wantsSuggestions.set(false);
        }
        break;
      case 'Tab':
        this.#wantsSuggestions.set(false);
        break;
    }
  }

  protected choose(suggestion: string): void {
    if (this.#locked()) return;
    const refused = this.#add([suggestion]);
    // the typed text searched for the suggestion, so it goes with it
    if (refused.length === 0) this.#setText('');
    this.#wantsSuggestions.set(false);
    this.focus();
  }

  protected remove(index: number): void {
    if (this.#locked()) return;
    // the button at this place stays for the next entry; after the last one the text field takes the focus
    const buttons = this.#host.nativeElement.querySelectorAll<HTMLElement>('.hx-chip-remove');
    const before = this.message();
    if (index < this.entries().length - 1) buttons[index]?.focus();
    else this.focus();
    // leaving the text field adds its text; what was said about that is kept
    const said = this.message();
    this.#removeAt(index, said === before ? '' : said);
  }

  protected onBlur(): void {
    this.marked.set(false);
    this.#wantsSuggestions.set(false);
    this.#addText();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this.#host.nativeElement.contains(next)) return;
    this.#onTouched();
    this.touch.emit();
  }

  #onBackspace(event: KeyboardEvent): void {
    const last = this.entries().length - 1;
    if (this.#locked() || this.inputRef().nativeElement.value !== '' || last < 0) return;
    event.preventDefault();
    // a held key deletes text; it must not go on into the entries
    if (event.repeat) return;
    if (this.marked()) {
      this.marked.set(false);
      this.#removeAt(last);
    } else {
      this.marked.set(true);
      this.#announce(this.#fill(this.markedMessage(), this.entries()[last]));
    }
  }

  #addText(): void {
    if (this.#locked() || this.text() === '') return;
    this.#setText(this.#add(this.text().split(SEPARATORS)).join(', '));
    this.#wantsSuggestions.set(false);
  }

  /** Adds the texts that are new and fit, announces what happened and returns those over the limit. */
  #add(texts: readonly string[]): string[] {
    const next = [...this.entries()];
    const added: string[] = [];
    const doubles = new Set<string>();
    const refused: string[] = [];
    const max = this.maxEntries() ?? Number.POSITIVE_INFINITY;
    for (const text of texts.map((t) => t.trim()).filter(Boolean)) {
      if (next.includes(text)) doubles.add(text);
      else if (next.length >= max) refused.push(text);
      else {
        next.push(text);
        added.push(text);
      }
    }
    const messages = [
      added.length ? this.#fill(this.addedMessage(), added.join(', ')) : '',
      ...[...doubles].map((text) => this.#fill(this.duplicateMessage(), text)),
      refused.length ? this.#fill(this.maxMessage(), String(max)) : '',
    ];
    this.#announce(messages.filter(Boolean).join('. '));
    if (added.length) this.#commit(next);
    return refused;
  }

  #removeAt(index: number, said = ''): void {
    const entry = this.entries()[index];
    this.marked.set(false);
    this.#commit(this.entries().filter((_, i) => i !== index));
    const removed = this.#fill(this.removedMessage(), entry);
    this.#announce([said, removed].filter(Boolean).join('. '));
  }

  /** Makes a suggestion the active one by key and scrolls it into view: the focus stays in the text field. */
  #moveTo(index: number): void {
    this.active.set(index);
    // after rendering: the key may have just opened the panel
    afterNextRender(
      () => {
        const option = this.#document.getElementById(this.optionId(index));
        if (typeof option?.scrollIntoView === 'function')
          option.scrollIntoView({ block: 'nearest' });
      },
      { injector: this.#injector },
    );
  }

  #showSuggestions(): void {
    this.panelWidth.set(this.#host.nativeElement.getBoundingClientRect().width);
    this.#wantsSuggestions.set(true);
  }

  protected closeSuggestions(): void {
    this.#wantsSuggestions.set(false);
  }

  #setText(text: string): void {
    this.text.set(text);
    // the binding alone misses a text that is the same as the last one rendered
    const field = this.inputRef().nativeElement;
    if (field.value !== text) field.value = text;
  }

  #announce(message: string): void {
    if (!message) return;
    // a live region only speaks when its text changes
    this.message.update((last) => (last === message ? `${message}\u00a0` : message));
  }

  #fill(template: string, value: string): string {
    return template.replace('{0}', () => value);
  }

  #commit(value: string[]): void {
    this.value.set(value);
    this.#onChange(value);
  }
}
