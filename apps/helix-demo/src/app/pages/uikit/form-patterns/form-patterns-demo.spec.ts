import type { HarnessLoader, TestElement } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxButtonHarness, HxDialogHarness, HxFieldHarness } from '@gravionlabs/helix-ui/testing';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { UIKIT_MENU_ITEMS } from '../uikit-menu-items';
import routes from '../uikit.routes';
import {
  CLONE_DURATION_MS,
  FormPatternsDemo,
  PICKED_FOLDER,
  PROFILE_NAME,
} from './form-patterns-demo';

describe('FormPatternsDemo', () => {
  let fixture: ComponentFixture<FormPatternsDemo>;
  let demo: FormPatternsDemo;

  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  /** The dialogs live in the overlay container, outside the fixture. */
  let root: HarnessLoader;
  /** The page itself: its buttons open the dialogs. */
  let page: HarnessLoader;

  const dialogs = () => root.getAllHarnesses(HxDialogHarness);
  const formDialog = (title = 'Clone vault') => root.getHarness(HxDialogHarness.with({ title }));
  const field = async (label: string, title?: string) =>
    (await formDialog(title)).getHarness(HxFieldHarness.with({ label }));
  const control = async (label: string, title?: string) =>
    (await (await field(label, title)).getControl())!;
  /** The input of a field; the folder field wraps its input in an input group. */
  const input = async (label: string, title?: string) => {
    const element = TestbedHarnessEnvironment.getNativeElement(await control(label, title));
    return (
      element.matches('input') ? element : element.querySelector('input')
    ) as HTMLInputElement;
  };
  const url = () => input('Repository URL');
  const folder = () => input('Target folder');
  const clickInDialog = async (text: string, title?: string) =>
    (await (await formDialog(title)).getHarness(HxButtonHarness.with({ text }))).click();
  /** A button of the question, which is a second dialog above the form. */
  const answer = async (text: string) =>
    (await root.getHarness(HxButtonHarness.with({ text }))).click();
  const submit = async (text = 'Clone', title?: string) =>
    (await formDialog(title)).getHarness(HxButtonHarness.with({ text }));
  /** What `aria-describedby` of a control points to: the wiring of the field, which no harness reads. */
  const describedBy = (element: Element) =>
    (element.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim());
  const type = (element: HTMLInputElement, value: string) => {
    element.value = value;
    element.dispatchEvent(new Event('input'));
  };
  const leave = (element: HTMLInputElement) => {
    element.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    element.dispatchEvent(new Event('blur'));
  };
  const pressEscape = () =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
  const trigger = (text: string) => page.getHarness(HxButtonHarness.with({ text }));
  const open = async () => {
    const button = await trigger('Clone vault…');
    await button.focus();
    await button.click();
    await settle();
  };

  beforeEach(async () => {
    // jsdom has no layout: without client rects nothing counts as tabbable for the focus trap
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(FormPatternsDemo);
    demo = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    page = TestbedHarnessEnvironment.loader(fixture);
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    fixture.destroy();
    fixture.nativeElement.remove();
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => c.remove());
  });

  it('is a page of the uikit menu with a route of its own', () => {
    expect(UIKIT_MENU_ITEMS).toContainEqual(
      expect.objectContaining({ label: 'Form patterns', path: 'form-patterns' }),
    );
    expect(routes.find((r) => r.path === 'form-patterns')?.component).toBe(FormPatternsDemo);
  });

  it('opens an md dialog with one primary submit button and Cancel in the footer', async () => {
    await open();
    expect(document.querySelector('.hx-dialog-panel')?.classList).toContain('hx-dialog-size-md');
    const footer = await (
      await formDialog()
    ).getAllHarnesses(HxButtonHarness.with({ ancestor: '.hx-dialog-footer' }));
    const hosts: TestElement[] = await Promise.all(footer.map((b) => b.host()));
    expect(
      await Promise.all(
        footer.map(async (b, i) => [await b.getText(), await hosts[i].getProperty('type')]),
      ),
    ).toEqual([
      ['Cancel', 'button'],
      ['Clone', 'submit'],
    ]);
    expect(await hosts[0].hasClass('hx-button-text')).toBe(true);
    expect(await hosts[0].hasClass('hx-button-secondary')).toBe(true);
  });

  it('labels each field, with the hint on the URL and a read-only path with a browse button', async () => {
    await open();
    for (const label of ['Repository URL', 'Target folder']) {
      const element = await input(label);
      expect(element.labels).toHaveLength(1);
      expect(element.labels![0].textContent).toContain(label);
      expect(await (await field(label)).isRequired()).toBe(true);
      expect(element.getAttribute('aria-required')).toBe('true');
      expect(element.hasAttribute('aria-invalid')).toBe(false);
    }
    expect(await (await field('Repository URL')).getHint()).toBe('HTTPS or SSH');
    expect(describedBy(await url())).toEqual(['HTTPS or SSH']);
    expect((await folder()).readOnly).toBe(true);
    await clickInDialog('Browse…');
    await settle();
    expect((await folder()).value).toBe(PICKED_FOLDER);
  });

  it('shows each error on submit, wired with aria-invalid and aria-describedby', async () => {
    await open();
    expect(await (await submit()).isDisabled()).toBe(false);
    await (await submit()).click();
    await settle();
    const urlField = await field('Repository URL');
    expect(await urlField.isInvalid()).toBe(true);
    expect(await urlField.getError()).toBe('Enter a repository URL');
    expect(describedBy(await url())).toEqual(['HTTPS or SSH', 'Enter a repository URL']);
    const folderField = await field('Target folder');
    expect(await folderField.isInvalid()).toBe(true);
    expect(await folderField.getError()).toBe('Choose a target folder');
    expect(describedBy(await folder())).toEqual(['Choose a target folder']);
    expect(demo.saving()).toBe(false);
    expect(await dialogs()).toHaveLength(1);
  });

  it('shows no error before the first submit, also not when a field is left', async () => {
    await open();
    leave(await url());
    await settle();
    const urlField = await field('Repository URL');
    expect(await urlField.isInvalid()).toBe(false);
    expect(await urlField.getError()).toBeNull();
    expect(describedBy(await url())).toEqual(['HTTPS or SSH']);
  });

  it('shows no error of an earlier submit when it opens again', async () => {
    await open();
    await (await submit()).click();
    await settle();
    pressEscape();
    await settle();

    await open();
    leave(await url());
    await settle();
    expect(await (await field('Repository URL')).isInvalid()).toBe(false);
    expect(await (await field('Target folder')).isInvalid()).toBe(false);
  });

  it('starts on the first field and gives the focus back when it closes', async () => {
    await open();
    expect(document.activeElement).toBe(await url());
    pressEscape();
    await settle();
    expect(document.activeElement).toBe(
      TestbedHarnessEnvironment.getNativeElement(await (await trigger('Clone vault…')).host()),
    );
  });

  it('submits on Enter: the primary button is the default button of the form', async () => {
    await open();
    const form = (await url()).form!;
    // Implicit submission presses the first submit button of the form, wherever it is; jsdom does not
    // do that for a key press, so the test presses the button the browser would press.
    const defaultButton = [...document.querySelectorAll('button')].find(
      (b) => b.type === 'submit' && b.form === form,
    );
    const clone = TestbedHarnessEnvironment.getNativeElement(await (await submit()).host());
    expect(defaultButton).toBe(clone);
    type(await url(), 'git@example.com:ada/notes.git');
    await clickInDialog('Browse…');
    await settle();
    // looked up before the timers are faked: a harness waits for the fixture to be stable
    const cancel = TestbedHarnessEnvironment.getNativeElement(
      await (await submit('Cancel')).host(),
    ) as HTMLButtonElement;
    vi.useFakeTimers();
    defaultButton!.click();
    expect(demo.saving()).toBe(true);
    fixture.detectChanges();
    expect(clone.getAttribute('aria-busy')).toBe('true');
    expect(cancel.disabled).toBe(true);
    // a second Enter while it runs starts nothing
    const add = vi.spyOn(demo.form, 'getRawValue');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(add).not.toHaveBeenCalled();

    vi.advanceTimersByTime(CLONE_DURATION_MS);
    vi.useRealTimers();
    await settle();
    expect(demo.saving()).toBe(false);
    expect(await dialogs()).toHaveLength(0);
    expect(document.body.textContent).toContain('Vault cloned');
  });

  it('closes on Escape while nothing would be lost', async () => {
    await open();
    pressEscape();
    await settle();
    expect(demo.open()).toBe(false);
    expect(await dialogs()).toHaveLength(0);
  });

  const closeButton = async () => (await formDialog()).close();

  it.each([
    ['Escape', () => pressEscape()],
    ['the close button', () => closeButton()],
    ['Cancel', () => clickInDialog('Cancel')],
  ])('asks before %s discards unsaved changes', async (_name, close) => {
    await open();
    type(await url(), 'https://example.com/notes.git');
    await settle();
    await close();
    await settle();
    await answer('Keep editing');
    await settle();
    expect(demo.open()).toBe(true);
    expect((await url()).value).toBe('https://example.com/notes.git');

    await close();
    await settle();
    await answer('Discard');
    await settle();
    expect(demo.open()).toBe(false);
    expect(await dialogs()).toHaveLength(0);

    await open();
    expect((await url()).value).toBe('');
    expect(await (await field('Repository URL')).isInvalid()).toBe(false);
  });

  it('stays open on Escape and the close button while it clones', async () => {
    await open();
    type(await url(), 'git@example.com:ada/notes.git');
    await clickInDialog('Browse…');
    await settle();
    await (await submit()).click();
    pressEscape();
    await closeButton();
    await settle();
    expect(demo.saving()).toBe(true);
    expect(demo.open()).toBe(true);
    expect(await dialogs()).toHaveLength(1);
  });

  it('shows inherited values and resets a field with its own to it', async () => {
    const branch = await page.getHarness(HxFieldHarness.with({ label: 'Default branch' }));
    const element = TestbedHarnessEnvironment.getNativeElement(await branch.host()) as HTMLElement;
    const text = () => element.querySelector('.hx-field-inherited-state')?.textContent?.trim();
    expect(text()).toBe('Overridden, instead of main (workspace)');
    element.querySelector<HTMLButtonElement>('.hx-field-reset')!.click();
    await settle();
    expect(demo.settings.controls.branch.value).toBe('');
    expect(text()).toBe('In force: main (workspace)');
    expect(document.body.textContent).toContain('In force: 10 (default)');
    expect(document.body.textContent).toContain('In force: On (default)');
  });

  describe('Edit profile', () => {
    const name = () => input('Name', 'Edit profile');
    const edit = async () => {
      await (await trigger('Edit profile…')).click();
      await settle();
    };
    const cancel = () => clickInDialog('Cancel', 'Edit profile');
    const save = async () => (await submit('Save', 'Edit profile')).click();

    it('closes without a question while nothing changed', async () => {
      await edit();
      pressEscape();
      await settle();
      expect(await dialogs()).toHaveLength(0);
    });

    it('asks before it discards a change', async () => {
      await edit();
      type(await name(), 'Grace');
      pressEscape();
      await settle();
      await answer('Keep editing');
      await settle();
      expect((await name()).value).toBe('Grace');

      await cancel();
      await settle();
      await answer('Discard');
      await settle();
      expect(await dialogs()).toHaveLength(0);

      await edit();
      expect((await name()).value).toBe(PROFILE_NAME);
    });

    it('saves without a question', async () => {
      await edit();
      type(await name(), 'Grace');
      await save();
      await settle();
      expect(await dialogs()).toHaveLength(0);
      expect(document.body.textContent).toContain('Profile saved');
    });

    it('shows no error of an earlier submit when it opens again', async () => {
      await edit();
      type(await name(), '');
      await save();
      await settle();
      await cancel();
      await settle();
      await answer('Discard');
      await settle();

      await edit();
      type(await name(), '');
      leave(await name());
      await settle();
      expect(await (await field('Name', 'Edit profile')).isInvalid()).toBe(false);
    });

    it('stays open without a name', async () => {
      await edit();
      type(await name(), '');
      await save();
      await settle();
      expect(await (await field('Name', 'Edit profile')).isInvalid()).toBe(true);
    });
  });
});
