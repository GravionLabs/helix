import { Component, ErrorHandler, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HX_DIALOG_DATA,
  HxDialog,
  type HxDialogCloseReason,
  type HxDialogConfig,
  type HxDialogPosition,
  HxDialogRef,
  HxDialogService,
  type HxDialogSize,
} from './dialog';
import { HxDialogFooter } from './dialog-footer';
import { HxButton } from '../button/button';

const REASONS: HxDialogCloseReason[] = ['escape', 'close-button', 'backdrop'];
type Guard = NonNullable<HxDialogConfig['canClose']>;

/** Asks for a close the way the user does. */
function userClose(reason: HxDialogCloseReason): void {
  if (reason === 'escape') {
    (document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    return;
  }
  const selector = reason === 'backdrop' ? '.hx-dialog-backdrop' : '.hx-dialog-close';
  (document.querySelector(selector) as HTMLElement).click();
}

/** A promise of a guard answer, resolved or rejected by the test. */
function deferred() {
  let resolve!: (allowed: boolean) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<boolean>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

@Component({
  imports: [HxDialog],
  template: `
    <button id="opener" type="button" (click)="open.set(true)">Open</button>
    <hx-dialog
      [(visible)]="open"
      header="Edit profile"
      [width]="width()"
      [size]="size()"
      [modal]="modal()"
      [closeOnEscape]="closeOnEscape()"
      [dismissableMask]="mask()"
      [closable]="closable()"
      [position]="position()"
      [canClose]="guard()"
      (shown)="log.push('shown')"
      (hidden)="log.push('hidden')"
    >
      <input id="name" />
      <div hxDialogFooter><button id="save" type="button">Save</button></div>
    </hx-dialog>
    <hx-dialog id="unnamed" [visible]="unnamed()" ariaLabel="Notice">Hello</hx-dialog>
  `,
})
class Host {
  open = signal(false);
  width = signal<string | undefined>('20rem');
  size = signal<HxDialogSize>('md');
  modal = signal(true);
  closeOnEscape = signal(true);
  mask = signal(false);
  closable = signal(true);
  position = signal<HxDialogPosition>('center');
  unnamed = signal(false);
  guard = signal<HxDialogConfig['canClose']>(undefined);
  log: string[] = [];
}

@Component({
  template: `<p class="dyn">{{ data.who }}</p><button id="done" (click)="ref.close('ok')">Done</button>`,
})
class Dyn {
  data = inject(HX_DIALOG_DATA) as { who: string };
  ref = inject(HxDialogRef);
}

@Component({
  imports: [HxDialog, HxDialogFooter],
  template: `
    <input id="field" />
    @if (extra()) {
      <button hxDialogFooter id="delete" type="button">Delete</button>
    }
    <button hxDialogFooter id="cancel" type="button">Cancel</button>
    <button hxDialogFooter id="ok" type="button">OK</button>
    <hx-dialog [visible]="nested()" header="Nested">
      <button hxDialogFooter id="inner" type="button">Inner</button>
    </hx-dialog>
  `,
})
class WithFooter {
  extra = signal(false);
  nested = signal(false);
}

@Component({
  imports: [HxDialog],
  template: `
    <hx-dialog [visible]="true" header="Edit">
      <input id="field" />
      <button hxDialogFooter id="cancel" type="button">Cancel</button>
      <button hxDialogFooter id="ok" type="button">OK</button>
      @if (destructive()) {
        <button hxDialogFooterStart id="delete" type="button">Delete</button>
      }
    </hx-dialog>
  `,
})
class WithFooterStart {
  destructive = signal(true);
}

@Component({
  imports: [HxDialogFooter],
  template: `
    <input id="field" />
    <button hxDialogFooter id="cancel" type="button">Cancel</button>
    <button hxDialogFooter id="ok" type="button">OK</button>
    @if (destructive()) {
      <button hxDialogFooterStart id="delete" type="button">Delete</button>
    }
  `,
})
class ServiceWithFooterStart {
  destructive = signal(true);
}

/** The ids of the end-aligned actions of a footer: its children without the start group. */
const endIds = (footer: Element) =>
  Array.from(footer.querySelectorAll(':scope > :not(.hx-dialog-footer-start)'), (e) => e.id);

/** The ids in the start group of a footer. */
const startIds = (footer: Element) =>
  Array.from(footer.querySelectorAll(':scope > .hx-dialog-footer-start > *'), (e) => e.id);

/** The ids of the controls of the open dialog, in DOM order, which is the tab order. */
const controlIds = () =>
  Array.from(document.querySelectorAll('.hx-dialog :is(input, button[id])'), (e) => e.id);

describe('HxDialog footer start group', () => {
  const settle = async (fixture: ComponentFixture<unknown>) => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();
  };

  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('puts hxDialogFooterStart in the start group, which comes first in DOM and tab order', async () => {
    const fixture = TestBed.createComponent(WithFooterStart);
    await settle(fixture);
    const footer = document.querySelector('.hx-dialog-footer') as HTMLElement;
    expect(footer.firstElementChild?.className).toBe('hx-dialog-footer-start');
    expect(startIds(footer)).toEqual(['delete']);
    expect(endIds(footer)).toEqual(['cancel', 'ok']);
    expect(controlIds()).toEqual(['field', 'delete', 'cancel', 'ok']);
    expect(footer.querySelectorAll('[tabindex]')).toHaveLength(0);
  });

  it('leaves the start group empty, so not rendered, without a start element', async () => {
    const fixture = TestBed.createComponent(WithFooterStart);
    fixture.componentInstance.destructive.set(false);
    await settle(fixture);
    const footer = document.querySelector('.hx-dialog-footer') as HTMLElement;
    const group = footer.querySelector('.hx-dialog-footer-start') as HTMLElement;
    // `:empty` is what the style hides: no element and no text, not even white space
    expect(group.matches(':empty')).toBe(true);
    expect(endIds(footer)).toEqual(['cancel', 'ok']);

    fixture.componentInstance.destructive.set(true);
    await settle(fixture);
    expect(startIds(footer)).toEqual(['delete']);
  });
});

describe('HxDialog', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const container = () => document.querySelector('.cdk-dialog-container') as HTMLElement | null;
  const frame = () => document.querySelector('.hx-dialog') as HTMLElement | null;
  const backdrop = () => document.querySelector('.hx-dialog-backdrop') as HTMLElement | null;
  const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await wait(20);
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const press = (key: string) =>
    (document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true }),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('shows nothing while closed and creates the content when opened', async () => {
    expect(frame()).toBeNull();
    host.open.set(true);
    await settle();
    expect(frame()).toBeTruthy();
    expect(frame()?.querySelector('#name')).toBeTruthy();
    expect(host.log).toEqual(['shown']);
  });

  it('is a labelled modal dialog with a mask, a title heading, content and a footer', async () => {
    host.open.set(true);
    await settle();
    expect(container()?.getAttribute('role')).toBe('dialog');
    expect(container()?.getAttribute('aria-modal')).toBe('true');
    const title = frame()?.querySelector('h2.hx-dialog-title') as HTMLElement;
    expect(title.textContent?.trim()).toBe('Edit profile');
    expect(container()?.getAttribute('aria-labelledby')).toBe(title.id);
    expect(backdrop()).toBeTruthy();
    expect(frame()?.querySelector('.hx-dialog-footer #save')).toBeTruthy();
    expect((document.querySelector('.cdk-overlay-pane') as HTMLElement).style.width).toBe('20rem');
  });

  const pane = () => document.querySelector('.cdk-overlay-pane') as HTMLElement;
  const sizeClasses = () =>
    [...pane().classList].filter((name) => name.startsWith('hx-dialog-size-'));

  it('is size md by default', async () => {
    host.unnamed.set(true);
    await settle();
    expect(sizeClasses()).toEqual(['hx-dialog-size-md']);
    expect(pane().style.width).toBe('');
  });

  it.each(['sm', 'md', 'lg'] as const)(
    'size %s sets its class and no fixed width',
    async (size) => {
      host.width.set(undefined);
      host.size.set(size);
      host.open.set(true);
      await settle();
      expect(sizeClasses()).toEqual([`hx-dialog-size-${size}`]);
      expect(pane().style.width).toBe('');
    },
  );

  it.each(['sm', 'md', 'lg'] as const)('width wins over size %s', async (size) => {
    host.size.set(size);
    host.open.set(true);
    await settle();
    // an inline width beats the width of the size class
    expect(pane().style.width).toBe('20rem');
  });

  it('uses ariaLabel when there is no header', async () => {
    host.unnamed.set(true);
    await settle();
    expect(container()?.getAttribute('aria-label')).toBe('Notice');
    expect(container()?.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('moves the focus to the first control of the content, and gives it back when closed', async () => {
    // jsdom has no layout, so the CDK would find nothing visible to focus
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    (document.getElementById('opener') as HTMLElement).focus();
    host.open.set(true);
    await settle();
    expect(document.activeElement?.id).toBe('name');
    host.open.set(false);
    await settle();
    expect(frame()).toBeNull();
    expect(document.activeElement?.id).toBe('opener');
    expect(host.log).toEqual(['shown', 'hidden']); // closing by setting visible is reported too
  });

  it('the close button closes it and sets visible to false', async () => {
    host.open.set(true);
    await settle();
    const close = frame()?.querySelector('.hx-dialog-close') as HTMLButtonElement;
    expect(close.getAttribute('aria-label')).toBe('Close');
    close.click();
    await settle();
    expect(host.open()).toBe(false);
    expect(frame()).toBeNull();
    expect(host.log).toEqual(['shown', 'hidden']);
  });

  it('has no close button when not closable', async () => {
    host.closable.set(false);
    host.open.set(true);
    await settle();
    expect(frame()?.querySelector('.hx-dialog-close')).toBeNull();
  });

  it('Escape closes it, unless closeOnEscape is off', async () => {
    host.closeOnEscape.set(false);
    host.open.set(true);
    await settle();
    press('Escape');
    await settle();
    expect(host.open()).toBe(true);
    host.closeOnEscape.set(true);
    await settle();
    press('Escape');
    await settle();
    expect(host.open()).toBe(false);
  });

  it('clicking the mask closes it only with dismissableMask', async () => {
    host.open.set(true);
    await settle();
    backdrop()?.click();
    await settle();
    expect(host.open()).toBe(true);
    host.open.set(false);
    host.mask.set(true);
    await settle();
    host.open.set(true);
    await settle();
    backdrop()?.click();
    await settle();
    expect(host.open()).toBe(false);
  });

  describe('canClose', () => {
    const openWith = async (guard: HxDialogConfig['canClose']) => {
      host.mask.set(true);
      host.guard.set(guard);
      host.open.set(true);
      await settle();
    };

    it.each(REASONS)('false keeps it open on %s', async (reason) => {
      const guard = vi.fn<Guard>(() => false);
      await openWith(guard);
      userClose(reason);
      await settle();
      expect(guard).toHaveBeenCalledExactlyOnceWith(reason);
      expect(host.open()).toBe(true);
      expect(frame()).toBeTruthy();
      expect(host.log).toEqual(['shown']);
    });

    it.each(REASONS)('a promise of false keeps it open on %s', async (reason) => {
      const guard = vi.fn<Guard>(() => Promise.resolve(false));
      await openWith(guard);
      userClose(reason);
      await settle();
      expect(guard).toHaveBeenCalledExactlyOnceWith(reason);
      expect(host.open()).toBe(true);
      expect(frame()).toBeTruthy();
    });

    it.each(REASONS)('true and a promise of true close it on %s', async (reason) => {
      for (const answer of [true, Promise.resolve(true)]) {
        await openWith(() => answer);
        userClose(reason);
        await settle();
        expect(host.open()).toBe(false);
        expect(frame()).toBeNull();
      }
    });

    it('is not asked on a mask click without dismissableMask, nor on Escape without closeOnEscape', async () => {
      const guard = vi.fn<Guard>(() => true);
      host.closeOnEscape.set(false);
      host.guard.set(guard);
      host.open.set(true);
      await settle();
      userClose('backdrop');
      userClose('escape');
      await settle();
      expect(guard).not.toHaveBeenCalled();
      expect(host.open()).toBe(true);
    });

    it('is not asked when the app sets visible to false', async () => {
      const guard = vi.fn<Guard>(() => false);
      await openWith(guard);
      host.open.set(false);
      await settle();
      expect(guard).not.toHaveBeenCalled();
      expect(frame()).toBeNull();
    });

    it('ignores further requests while the promise is pending, and asks again afterwards', async () => {
      const answer = deferred();
      const guard = vi.fn<Guard>(() => answer.promise);
      await openWith(guard);
      REASONS.forEach(userClose);
      userClose('escape');
      expect(guard).toHaveBeenCalledExactlyOnceWith('escape');
      answer.resolve(false);
      await settle();
      expect(host.open()).toBe(true);
      userClose('close-button');
      expect(guard).toHaveBeenCalledTimes(2);
    });

    it('a late answer does not close a dialog opened since', async () => {
      const answer = deferred();
      await openWith(() => answer.promise);
      userClose('escape');
      host.open.set(false);
      await settle();
      host.open.set(true);
      await settle();
      answer.resolve(true);
      await settle();
      expect(host.open()).toBe(true);
      expect(frame()).toBeTruthy();
    });

    it.each([
      [
        'throws',
        (error: Error) => {
          throw error;
        },
      ],
      ['rejects', (error: Error) => Promise.reject(error)],
    ])('a guard that %s keeps it open and reports the error', async (_name, fail) => {
      const handled = vi
        .spyOn(TestBed.inject(ErrorHandler), 'handleError')
        .mockImplementation(() => undefined);
      const error = new Error('guard');
      const guard = vi.fn<Guard>(() => fail(error));
      await openWith(guard);
      userClose('escape');
      await settle();
      expect(handled).toHaveBeenCalledWith(error);
      expect(host.open()).toBe(true);
      userClose('escape');
      expect(guard).toHaveBeenCalledTimes(2);
    });
  });

  it('a non-modal dialog has no mask and is not aria-modal', async () => {
    host.modal.set(false);
    host.open.set(true);
    await settle();
    expect(backdrop()).toBeNull();
    expect(container()?.getAttribute('aria-modal')).toBe('false');
  });

  it('positions the dialog', async () => {
    host.position.set('top-right');
    host.open.set(true);
    await settle();
    const wrapper = document.querySelector('.cdk-global-overlay-wrapper') as HTMLElement;
    expect(wrapper.style.alignItems).toBe('flex-start');
    expect(wrapper.style.justifyContent).toBe('flex-end');
  });
});

describe('HxDialogService', () => {
  let service: HxDialogService;
  const frame = () => document.querySelector('.hx-dialog') as HTMLElement | null;
  const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HxDialogService);
  });

  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('opens a component with the data, a header and a labelled dialog', async () => {
    const ref = service.open(Dyn, { data: { who: 'Amy' }, header: 'Hello', width: '15rem' });
    await wait();
    expect(frame()?.querySelector('.dyn')?.textContent).toBe('Amy');
    const container = document.querySelector('.cdk-dialog-container') as HTMLElement;
    expect(container.getAttribute('role')).toBe('dialog');
    expect(container.getAttribute('aria-labelledby')).toBe(frame()?.querySelector('h2')?.id);
    expect(ref.componentInstance).toBeInstanceOf(Dyn);
    ref.close();
  });

  it('the component closes it with a result', async () => {
    const ref = service.open<Dyn, string>(Dyn, { data: { who: 'x' } });
    const results: (string | undefined)[] = [];
    ref.closed.subscribe((r) => results.push(r));
    await wait();
    (document.getElementById('done') as HTMLElement).click();
    await wait();
    expect(results).toEqual(['ok']);
    expect(frame()).toBeNull();
  });

  it('Escape and the close button close it without a result; the mask only with dismissableMask', async () => {
    const ref = service.open<Dyn, string>(Dyn, { data: { who: 'x' }, header: 'T' });
    const results: (string | undefined)[] = [];
    ref.closed.subscribe((r) => results.push(r));
    await wait();
    (document.querySelector('.hx-dialog-backdrop') as HTMLElement).click();
    await wait();
    expect(frame()).toBeTruthy();
    (document.querySelector('.hx-dialog-close') as HTMLElement).click();
    await wait();
    expect(results).toEqual([undefined]);

    const second = service.open(Dyn, { data: { who: 'y' }, dismissableMask: true });
    await wait();
    (document.querySelector('.hx-dialog-backdrop') as HTMLElement).click();
    await wait();
    expect(frame()).toBeNull();
    second.close();

    service.open(Dyn, { data: { who: 'z' } });
    await wait();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await wait();
    expect(frame()).toBeNull();
  });

  describe('footer', () => {
    const open = async () => {
      const ref = service.open(WithFooter);
      await wait();
      const footer = document.querySelector('.hx-dialog-footer') as HTMLElement;
      return { ref, footer, component: ref.componentInstance as WithFooter };
    };

    it('moves the hxDialogFooter buttons into the footer, in DOM order', async () => {
      // jsdom has no layout, so the CDK would find nothing visible to focus
      vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
        {},
      ] as unknown as DOMRectList);
      const { ref, footer } = await open();
      expect(endIds(footer)).toEqual(['cancel', 'ok']);
      expect(document.querySelector('.hx-dialog-content button')).toBeNull();
      const tabbable = Array.from(frame()?.querySelectorAll('input, button') ?? [], (e) => e.id);
      expect(tabbable.slice(0, 3)).toEqual(['field', 'cancel', 'ok']);
      expect(document.activeElement?.id).toBe('field');
      ref.close();
    });

    it('keeps the template order for a button created later and removes it again', async () => {
      const { ref, footer, component } = await open();
      for (const shown of [true, false, true]) {
        component.extra.set(shown);
        await wait();
        expect(endIds(footer)).toEqual(shown ? ['delete', 'cancel', 'ok'] : ['cancel', 'ok']);
        expect(document.querySelectorAll('#delete')).toHaveLength(shown ? 1 : 0);
      }
      ref.close();
      await wait();
      expect(document.querySelector('#cancel')).toBeNull();
    });

    it('leaves the footer of an hx-dialog inside the component alone', async () => {
      const { ref, footer, component } = await open();
      component.nested.set(true);
      await wait();
      expect(endIds(footer)).toEqual(['cancel', 'ok']);
      const inner = document.querySelector('#inner') as HTMLElement;
      expect(inner.closest('.hx-dialog-footer')).toBeTruthy();
      expect(inner.closest('.hx-dialog-footer')).not.toBe(footer);
      ref.close();
    });
  });

  describe('footer start group', () => {
    const open = async () => {
      const ref = service.open(ServiceWithFooterStart);
      await wait();
      const footer = document.querySelector('.hx-dialog-footer') as HTMLElement;
      return { ref, footer, component: ref.componentInstance as ServiceWithFooterStart };
    };

    it('moves hxDialogFooterStart into the start group, first in DOM and tab order', async () => {
      const { ref, footer } = await open();
      expect(startIds(footer)).toEqual(['delete']);
      expect(endIds(footer)).toEqual(['cancel', 'ok']);
      expect(controlIds()).toEqual(['field', 'delete', 'cancel', 'ok']);
      expect(document.querySelector('.hx-dialog-content button')).toBeNull();
      ref.close();
    });

    it('empties the group again when the start element is destroyed', async () => {
      const { ref, footer, component } = await open();
      const group = footer.querySelector('.hx-dialog-footer-start') as HTMLElement;
      for (const shown of [false, true, false]) {
        component.destructive.set(shown);
        await wait();
        expect(startIds(footer)).toEqual(shown ? ['delete'] : []);
        expect(group.matches(':empty')).toBe(!shown);
        expect(endIds(footer)).toEqual(['cancel', 'ok']);
      }
      ref.close();
    });

    it('has an empty group in a dialog without a start element', async () => {
      const ref = service.open(WithFooter);
      await wait();
      expect(document.querySelector('.hx-dialog-footer-start')?.matches(':empty')).toBe(true);
      ref.close();
    });
  });

  describe('size', () => {
    const pane = () => document.querySelector('.hx-dialog-panel') as HTMLElement;

    it('sets no size class without size', async () => {
      service.open(Dyn, { data: { who: 's' } });
      await wait();
      expect(pane().className).not.toContain('hx-dialog-size-');
    });

    it.each(['sm', 'md', 'lg'] as const)('sets the class of size %s', async (size) => {
      service.open(Dyn, { data: { who: 's' }, size });
      await wait();
      expect(pane().classList).toContain(`hx-dialog-size-${size}`);
    });

    it('lets width win over size', async () => {
      service.open(Dyn, { data: { who: 's' }, size: 'lg', width: '20rem' });
      await wait();
      expect(pane().classList).toContain('hx-dialog-size-lg');
      expect(pane().style.width).toBe('20rem');
    });
  });

  describe('canClose', () => {
    const openWith = async (canClose: HxDialogConfig['canClose']) => {
      const ref = service.open<Dyn, string>(Dyn, {
        data: { who: 'g' },
        dismissableMask: true,
        canClose,
      });
      const results: (string | undefined)[] = [];
      ref.closed.subscribe((r) => results.push(r));
      await wait();
      return { ref, results };
    };

    it.each(REASONS)('false and a promise of false keep it open on %s', async (reason) => {
      for (const answer of [false, Promise.resolve(false)]) {
        const guard = vi.fn<Guard>(() => answer);
        const { ref, results } = await openWith(guard);
        userClose(reason);
        await wait();
        expect(guard).toHaveBeenCalledExactlyOnceWith(reason);
        expect(results).toEqual([]);
        expect(frame()).toBeTruthy();
        ref.close();
      }
    });

    it.each(REASONS)('true and a promise of true close it on %s', async (reason) => {
      for (const answer of [true, Promise.resolve(true)]) {
        const { results } = await openWith(() => answer);
        userClose(reason);
        await wait();
        expect(results).toEqual([undefined]);
        expect(frame()).toBeNull();
      }
    });

    it('is not asked by HxDialogRef.close()', async () => {
      const guard = vi.fn<Guard>(() => false);
      const { ref, results } = await openWith(guard);
      ref.close('saved');
      await wait();
      expect(guard).not.toHaveBeenCalled();
      expect(results).toEqual(['saved']);
      expect(frame()).toBeNull();
    });

    it('ignores a second Escape while the promise is pending', async () => {
      const answer = deferred();
      const guard = vi.fn<Guard>(() => answer.promise);
      const { results } = await openWith(guard);
      userClose('escape');
      userClose('escape');
      userClose('close-button');
      expect(guard).toHaveBeenCalledExactlyOnceWith('escape');
      answer.resolve(true);
      await wait();
      expect(results).toEqual([undefined]);
    });
  });
});

/** A mouse click as WebKit does it: the focus goes to what is around the button, not to the button. */
function mouseClick(button: HTMLElement): void {
  button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  const around = button.parentElement?.closest<HTMLElement>('[tabindex]');
  if (around) around.focus();
  else (document.activeElement as HTMLElement | null)?.blur();
  button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

@Component({
  imports: [HxDialog],
  template: `
    <input id="elsewhere" />
    <div id="panel" tabindex="0">
      @if (hasOpener()) {
        <button id="opener" type="button" [disabled]="disabled()" (click)="openOnClick && open()">
          <span id="label">Open</span>
        </button>
      }
      <div id="background">Text</div>
    </div>
    <hx-dialog [(visible)]="visible" header="Edit"><input /></hx-dialog>
  `,
})
class Openers {
  readonly #service = inject(HxDialogService);
  visible = signal(false);
  hasOpener = signal(true);
  disabled = signal(false);
  useService = false;
  /** Off for a click that opens nothing by itself. */
  openOnClick = true;
  ref: HxDialogRef | undefined;

  open(): void {
    if (this.useService) this.ref = this.#service.open(Dyn, { data: { who: 'f' } });
    else this.visible.set(true);
  }
}

@Component({
  imports: [HxButton, HxDialog],
  template: `
    <button hx-button id="opener" type="button" (click)="created.set(true)">Open</button>
    @if (created()) {
      <hx-dialog [visible]="visible()" header="Late"><input /></hx-dialog>
    }
  `,
})
class CreatedByClick {
  created = signal(false);
  visible = signal(true);
}

describe.each(['hx-dialog', 'HxDialogService'])('%s: where the focus returns', (kind) => {
  let fixture: ComponentFixture<Openers>;
  let host: Openers;
  const byId = (id: string) => document.getElementById(id) as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();
  };
  const close = async () => {
    expect(document.querySelector('.hx-dialog')).toBeTruthy();
    (document.querySelector('.hx-dialog-close') as HTMLElement).click();
    await settle();
    expect(document.querySelector('.hx-dialog')).toBeNull();
  };

  beforeEach(async () => {
    // jsdom has no layout, so the CDK would find nothing visible to focus
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    fixture = TestBed.createComponent(Openers);
    host = fixture.componentInstance;
    host.useService = kind === 'HxDialogService';
    document.body.append(fixture.nativeElement);
    await settle();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fixture.nativeElement.remove();
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it.each(['opener', 'label'])('returns to the button clicked on its %s', async (id) => {
    mouseClick(byId(id));
    await settle();
    await close();
    expect(document.activeElement?.id).toBe('opener');
  });

  it('returns to the clicked button when the focus was on the body', async () => {
    byId('panel').removeAttribute('tabindex');
    mouseClick(byId('opener'));
    await settle();
    await close();
    expect(document.activeElement?.id).toBe('opener');
  });

  it('returns to the focused element when opened from the keyboard', async () => {
    byId('opener').focus();
    byId('opener').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    byId('opener').click();
    await settle();
    await close();
    expect(document.activeElement?.id).toBe('opener');
  });

  it('returns to the focused element when code clicks the button', async () => {
    byId('elsewhere').focus();
    byId('opener').click();
    await settle();
    await close();
    expect(document.activeElement?.id).toBe('elsewhere');
  });

  it('returns to the focused element when the click did not move the focus away', async () => {
    byId('elsewhere').focus();
    // a toolbar button that prevents mousedown leaves the focus where it was
    byId('opener').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await settle();
    await close();
    expect(document.activeElement?.id).toBe('elsewhere');
  });

  it.each([
    [
      'a key is pressed',
      () => byId('panel').dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true })),
    ],
    [
      'the pointer goes down again',
      () => byId('background').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })),
    ],
    ['the focus moves', () => ['elsewhere', 'panel'].forEach((id) => byId(id).focus())],
    ['another place is clicked', () => mouseClick(byId('background'))],
  ])('forgets the clicked button once %s', async (_name, then) => {
    host.openOnClick = false;
    mouseClick(byId('opener'));
    then();
    host.open();
    await settle();
    await close();
    expect(document.activeElement?.id).toBe('panel');
  });

  it.each([
    ['gone', () => host.hasOpener.set(false)],
    ['disabled', () => host.disabled.set(true)],
  ])('gives no focus to a button that is %s by then, without an error', async (_name, change) => {
    const handled = vi.spyOn(TestBed.inject(ErrorHandler), 'handleError');
    mouseClick(byId('opener'));
    await settle();
    const opener = byId('opener');
    change();
    await settle();
    await close();
    expect(document.activeElement).not.toBe(opener);
    expect(handled).not.toHaveBeenCalled();
  });
});

describe('hx-dialog created by the click that opens it', () => {
  it('returns the focus to the hx-button', async () => {
    const fixture = TestBed.createComponent(CreatedByClick);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 20));
    };
    document.body.append(fixture.nativeElement);
    await settle();
    mouseClick(document.getElementById('opener') as HTMLElement);
    await settle();
    fixture.componentInstance.visible.set(false);
    await settle();
    expect(document.activeElement?.id).toBe('opener');
    fixture.nativeElement.remove();
  });
});
