import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { disabled, FormField, form, readonly, required } from '@angular/forms/signals';
import { HxField } from '../field/field';
import { HxChipsInput } from './chips-input';

@Component({
  imports: [HxChipsInput, HxField, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <form>
      <hx-chips-input id="plain" ariaLabel="Plain" placeholder="Add a label" [(value)]="labels"
                      [suggestions]="suggestions()" [maxEntries]="max()" [disabled]="off()"
                      [readonly]="locked()" (touch)="touched = touched + 1" />
      <hx-chips-input id="reactive" ariaLabel="Reactive" [formControl]="control" />
      <hx-chips-input id="template" ariaLabel="Template" name="template" [(ngModel)]="model" />
      <hx-chips-input id="signal" ariaLabel="Signal" [formField]="f.tags" />
      <hx-field id="field" label="Tags" hint="Help" error="Add a tag">
        <hx-chips-input [formControl]="needed" />
      </hx-field>
    </form>
    <button id="outside" type="button">Outside</button>
  `,
})
class Host {
  readonly labels = signal<string[]>([]);
  readonly max = signal<number | undefined>(undefined);
  readonly off = signal(false);
  readonly locked = signal(false);
  readonly suggestions = signal(['Alpha', 'Beta', 'Gamma', 'Beta']);
  touched = 0;
  readonly control = new FormControl<string[] | null>(['one']);
  readonly needed = new FormControl<string[]>([], Validators.required);
  model = ['two'];
  readonly state = signal({ tags: ['three'] });
  readonly signalOff = signal(false);
  readonly signalLocked = signal(false);
  readonly f = form(this.state, (path) => {
    required(path.tags);
    disabled(path.tags, () => this.signalOff());
    readonly(path.tags, () => this.signalLocked());
  });
}

describe('HxChipsInput', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const el = (id: string) => (fixture.nativeElement as HTMLElement).querySelector(`#${id}`)!;
  const input = (id = 'plain') => el(id).querySelector<HTMLInputElement>('input')!;
  const entries = (id = 'plain') =>
    [...el(id).querySelectorAll('.hx-chips-input-text')].map((e) => e.textContent!.trim());
  const removeButtons = (id = 'plain') => [
    ...el(id).querySelectorAll<HTMLButtonElement>('.hx-chip-remove'),
  ];
  const marked = () => el('plain').querySelectorAll('.hx-chips-input-marked').length;
  const spoken = (id = 'plain') =>
    el(id)
      .querySelector('[role="status"]')!
      .textContent!.replace(/\u00a0/g, '');
  const options = () => [...document.querySelectorAll<HTMLElement>('.hx-chips-input-option')];
  const settle = async () => {
    await fixture.whenStable();
    fixture.detectChanges();
  };

  async function type(text: string, id = 'plain') {
    input(id).focus();
    input(id).value = text;
    input(id).dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  }

  async function press(key: string, init: KeyboardEventInit = {}, id = 'plain') {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    input(id).dispatchEvent(event);
    await settle();
    return event;
  }

  async function add(text: string, id = 'plain') {
    await type(text, id);
    await press('Enter', {}, id);
  }

  async function paste(text: string, id = 'plain') {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
    input(id).dispatchEvent(event);
    await settle();
    return event;
  }

  async function leave() {
    (el('outside') as HTMLElement).focus();
    await settle();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    await settle();
  });

  afterEach(() => {
    fixture.destroy();
    (fixture.nativeElement as HTMLElement).remove();
  });

  describe('adding', () => {
    it('adds the text on Enter and empties the field', async () => {
      await type('red');
      const event = await press('Enter');

      expect(event.defaultPrevented).toBe(true);
      expect(entries()).toEqual(['red']);
      expect(host.labels()).toEqual(['red']);
      expect(input().value).toBe('');
      expect(spoken()).toBe('red added');
    });

    it('leaves Enter in an empty field to the form', async () => {
      const event = await press('Enter');

      expect(event.defaultPrevented).toBe(false);
      expect(host.labels()).toEqual([]);
    });

    it('adds the text before a comma and keeps what follows', async () => {
      await type('red,');
      expect(host.labels()).toEqual(['red']);
      expect(input().value).toBe('');

      await type('gre,en');
      expect(host.labels()).toEqual(['red', 'gre']);
      expect(input().value).toBe('en');
    });

    it('empties the field of a single comma', async () => {
      await type(',');

      expect(input().value).toBe('');
      expect(host.labels()).toEqual([]);
    });

    it('adds the text when the field is left', async () => {
      await type('red');
      await leave();

      expect(host.labels()).toEqual(['red']);
      expect(input().value).toBe('');
      expect(host.touched).toBe(1);
    });

    it('adds several from pasted text with commas and line breaks', async () => {
      const event = await paste('red, green\r\nblue\nred,,');

      expect(event.defaultPrevented).toBe(true);
      expect(host.labels()).toEqual(['red', 'green', 'blue']);
      expect(input().value).toBe('');
    });

    it('joins pasted text with what is in the field at the selection', async () => {
      await type('abXXcd');
      input().setSelectionRange(2, 4);
      await paste('1,2');

      expect(host.labels()).toEqual(['ab1', '2cd']);
    });

    it('leaves a paste without a separator to the browser', async () => {
      const event = await paste('red');

      expect(event.defaultPrevented).toBe(false);
      expect(host.labels()).toEqual([]);
    });

    it('does not split or add while an input method composes', async () => {
      input().value = 'a,b';
      input().dispatchEvent(new InputEvent('input', { isComposing: true }));
      await press('Enter', { isComposing: true });
      expect(host.labels()).toEqual([]);

      input().dispatchEvent(new CompositionEvent('compositionend'));
      await settle();
      expect(host.labels()).toEqual(['a']);
    });
  });

  describe('spaces, empty texts and doubles', () => {
    it('cuts the spaces around an entry and adds no empty one', async () => {
      await add('  red  ');
      await add('   ');
      await paste(' , \n ');

      expect(host.labels()).toEqual(['red']);
      expect(input().value).toBe('');
    });

    it('does not add a double and says so, every time', async () => {
      await add('red');
      await add(' red ');

      expect(host.labels()).toEqual(['red']);
      const status = el('plain').querySelector('[role="status"]')!;
      expect(status.getAttribute('aria-live')).toBe('polite');
      expect(spoken()).toBe('red is already in the list');

      const first = status.textContent;
      await add('red');
      expect(status.textContent).not.toBe(first);
    });

    it('says what was added and what was double in one message', async () => {
      await paste('red,blue,red');

      expect(spoken()).toBe('red, blue added. red is already in the list');
    });
  });

  describe('removing', () => {
    beforeEach(async () => {
      host.labels.set(['a', 'b', 'c']);
      await settle();
    });

    it('names each button with its entry and keeps the focus on it for the next entry', async () => {
      expect(removeButtons().map((b) => b.getAttribute('aria-label'))).toEqual([
        'Remove a',
        'Remove b',
        'Remove c',
      ]);
      const button = removeButtons()[1];
      button.focus();
      button.click();
      await settle();

      expect(host.labels()).toEqual(['a', 'c']);
      expect(document.activeElement).toBe(removeButtons()[1]);
      expect(document.activeElement!.getAttribute('aria-label')).toBe('Remove c');
      expect(spoken()).toBe('b removed');
      expect(host.touched).toBe(0);
    });

    it('says both when the button takes the focus from a typed text', async () => {
      await type('new');
      // a click focuses the button before it removes
      removeButtons()[0].click();
      await settle();

      expect(host.labels()).toEqual(['b', 'c', 'new']);
      expect(spoken()).toBe('new added. a removed');
    });

    it('keeps the refusal of a typed text next to the removal', async () => {
      await type('b');
      removeButtons()[0].click();
      await settle();

      expect(spoken()).toBe('b is already in the list. a removed');
    });

    it('moves the focus to the field after the last entry is removed', async () => {
      removeButtons()[2].focus();
      removeButtons()[2].click();
      await settle();

      expect(host.labels()).toEqual(['a', 'b']);
      expect(document.activeElement).toBe(input());
      expect(host.touched).toBe(0);
    });

    it('marks the last entry on the first Backspace and removes it on the second', async () => {
      input().focus();
      await press('Backspace');
      expect(host.labels()).toEqual(['a', 'b', 'c']);
      expect(marked()).toBe(1);
      expect(spoken()).toBe('Press Backspace again to remove c');

      await press('Backspace');
      expect(host.labels()).toEqual(['a', 'b']);
      expect(marked()).toBe(0);
      expect(spoken()).toBe('c removed');
      expect(document.activeElement).toBe(input());
    });

    it('takes the mark away with another key, typing or leaving', async () => {
      input().focus();
      for (const other of [() => press('ArrowLeft'), () => type('x'), () => leave()]) {
        await type('');
        await press('Backspace');
        expect(marked()).toBe(1);
        await other();
        expect(marked()).toBe(0);
      }
      expect(host.labels()).toEqual(['a', 'b', 'c']);
    });

    it('does not remove with Backspace while there is text or the key is held', async () => {
      await type('xy');
      const event = await press('Backspace');
      expect(event.defaultPrevented).toBe(false);
      expect(marked()).toBe(0);

      await type('');
      await press('Backspace', { repeat: true });
      expect(marked()).toBe(0);
      await press('Backspace');
      await press('Backspace', { repeat: true });
      expect(host.labels()).toEqual(['a', 'b', 'c']);
    });
  });

  describe('maxEntries', () => {
    beforeEach(async () => {
      host.max.set(2);
      await settle();
    });

    it('refuses what does not fit, keeps it in the field and says the limit', async () => {
      await paste('a,b,c,d');

      expect(host.labels()).toEqual(['a', 'b']);
      expect(input().value).toBe('c, d');
      expect(spoken()).toBe('a, b added. No more than 2 entries');
    });

    it('leaves what is typed into a full list as it is, and no comma ends up in an entry', async () => {
      await paste('a,b');
      input().value = 'c ,';
      input().dispatchEvent(new InputEvent('input', { data: ',' }));
      await settle();
      expect(input().value).toBe('c ,');
      expect(spoken()).toBe('No more than 2 entries');

      host.max.set(3);
      await settle();
      await press('Enter');
      expect(host.labels()).toEqual(['a', 'b', 'c']);
    });

    it('offers no suggestions when full', async () => {
      await add('x');
      await add('y');
      await type('a');

      expect(options()).toEqual([]);
    });
  });

  describe('suggestions', () => {
    const names = () => options().map((o) => o.textContent!.trim());

    it('offers those that match and are not entries, once each', async () => {
      host.labels.set(['Alpha']);
      await settle();
      await type('a');

      expect(names()).toEqual(['Beta', 'Gamma']);
      expect(input().getAttribute('role')).toBe('combobox');
      expect(input().getAttribute('aria-expanded')).toBe('true');
      expect(el('plain').querySelectorAll('[role="status"]')[1].textContent).toBe('Suggestions: 2');
    });

    it('chooses with the arrows and Enter', async () => {
      await type('a');
      await press('ArrowDown');
      await press('ArrowDown');
      expect(input().getAttribute('aria-activedescendant')).toBe(options()[1].id);
      await press('Enter');

      expect(host.labels()).toEqual(['Beta']);
      expect(input().value).toBe('');
      expect(options()).toEqual([]);
    });

    it('scrolls the suggestion a key moves to into view', async () => {
      const scrolled: [string, unknown][] = [];
      // jsdom has no layout and no scrollIntoView
      HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, options?: unknown) {
        scrolled.push([this.textContent!.trim(), options]);
      };
      try {
        host.suggestions.set(Array.from({ length: 30 }, (_, i) => `Item ${i}`));
        await type('item');
        for (let i = 0; i < 20; i++) await press('ArrowDown');
        expect(scrolled.at(-1)).toEqual(['Item 19', { block: 'nearest' }]);

        await press('Escape');
        await press('ArrowUp');
        expect(scrolled.at(-1)).toEqual(['Item 29', { block: 'nearest' }]);
      } finally {
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
      }
    });

    it('chooses with a click', async () => {
      await type('ga');
      options()[0].click();
      await settle();

      expect(host.labels()).toEqual(['Gamma']);
      expect(input().value).toBe('');
      expect(document.activeElement).toBe(input());
    });

    it('closes with Escape and keeps free text possible', async () => {
      await type('bet');
      const escape = await press('Escape');
      expect(escape.defaultPrevented).toBe(true);
      expect(options()).toEqual([]);

      await press('Enter');
      expect(host.labels()).toEqual(['bet']);
    });

    it('has no combobox role without suggestions', () => {
      expect(input('reactive').getAttribute('role')).toBeNull();
      expect(input('reactive').getAttribute('aria-expanded')).toBeNull();
    });
  });

  describe('keyboard only', () => {
    it('reaches every entry and the field by Tab, with named native controls', async () => {
      host.labels.set(['a', 'b']);
      await settle();

      const stops = [
        ...el('plain').querySelectorAll<HTMLElement>('button, input, [tabindex]'),
      ].filter((e) => e.tabIndex >= 0);
      expect(stops.map((e) => e.localName)).toEqual(['button', 'button', 'input']);
      expect(stops.map((e) => e.getAttribute('aria-label'))).toEqual([
        'Remove a',
        'Remove b',
        'Plain',
      ]);
      expect(removeButtons().map((b) => b.type)).toEqual(['button', 'button']);
      const list = el('plain').querySelector('[role="list"]')!;
      expect(list.getAttribute('aria-label')).toBe('Entries');
      expect(list.querySelectorAll('[role="listitem"]')).toHaveLength(2);
    });
  });

  describe('placeholder, disabled and readonly', () => {
    it('shows the placeholder while there are no entries', async () => {
      expect(input().placeholder).toBe('Add a label');
      await add('red');
      expect(input().placeholder).toBe('');
    });

    it('adds and removes nothing when disabled', async () => {
      host.labels.set(['a']);
      host.off.set(true);
      await settle();

      expect(input().disabled).toBe(true);
      expect(removeButtons()[0].disabled).toBe(true);
      await paste('x,y');
      await press('Backspace');
      await press('Backspace');
      expect(host.labels()).toEqual(['a']);
    });

    it('shows the entries without buttons and stays focusable when readonly', async () => {
      host.labels.set(['a']);
      host.locked.set(true);
      await settle();

      expect(input().readOnly).toBe(true);
      expect(input().disabled).toBe(false);
      expect(entries()).toEqual(['a']);
      expect(removeButtons()).toEqual([]);
      await paste('x,y');
      await press('Backspace');
      await press('Backspace');
      await type('typed');
      await press('Enter');
      await leave();
      expect(host.labels()).toEqual(['a']);
    });
  });

  describe('forms', () => {
    it('works with a reactive form control', async () => {
      expect(entries('reactive')).toEqual(['one']);
      await add('more', 'reactive');
      expect(host.control.value).toEqual(['one', 'more']);
      await leave();
      expect(host.control.touched).toBe(true);

      host.control.reset();
      await settle();
      expect(entries('reactive')).toEqual([]);

      host.control.disable();
      await settle();
      expect(input('reactive').disabled).toBe(true);
    });

    it('drops the text that is no entry yet when the form writes a value', async () => {
      await type('half', 'reactive');
      host.control.setValue(['z']);
      await settle();

      expect(input('reactive').value).toBe('');
      expect(entries('reactive')).toEqual(['z']);
    });

    it('works with ngModel', async () => {
      expect(entries('template')).toEqual(['two']);
      await add('more', 'template');
      expect(host.model).toEqual(['two', 'more']);
    });

    it('works with signal forms, also disabled and readonly', async () => {
      expect(entries('signal')).toEqual(['three']);
      await add('more', 'signal');
      expect(host.state().tags).toEqual(['three', 'more']);
      await leave();
      expect(host.f.tags().touched()).toBe(true);

      host.signalLocked.set(true);
      await settle();
      expect(input('signal').readOnly).toBe(true);
      host.signalLocked.set(false);
      host.signalOff.set(true);
      await settle();
      expect(input('signal').disabled).toBe(true);
    });
  });

  describe('in hx-field', () => {
    it('is labelled, described and marked as required', () => {
      const label = el('field').querySelector('label')!;
      const hint = el('field').querySelector('.hx-field-hint')!;

      expect(label.getAttribute('for')).toBe(input('field').id);
      expect(input('field').getAttribute('aria-describedby')).toBe(hint.id);
      expect(input('field').getAttribute('aria-required')).toBe('true');
      expect(input('field').getAttribute('aria-invalid')).toBeNull();
    });

    it('shows the error once it was left empty, and takes it away with an entry', async () => {
      input('field').focus();
      await leave();
      const error = el('field').querySelector('.hx-field-error')!;

      expect(error.textContent!.trim()).toBe('Add a tag');
      expect(input('field').getAttribute('aria-invalid')).toBe('true');
      expect(input('field').getAttribute('aria-describedby')!.split(' ')).toContain(error.id);
      expect(el('field').querySelector('hx-chips-input')!.classList).toContain(
        'hx-chips-input-invalid',
      );

      await add('x', 'field');
      expect(input('field').getAttribute('aria-invalid')).toBeNull();
    });
  });
});
