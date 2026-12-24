import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { SAMPLE_SERVER_DELAY } from './sample-settings-server';
import { SettingsServerDemo } from './settings-server-demo';

describe('SettingsServerDemo', () => {
  let fixture: ComponentFixture<SettingsServerDemo>;
  let root: HTMLElement;

  /** Waits for the late answer of the sample server, then for the view. */
  const answer = async () => {
    await new Promise((resolve) => setTimeout(resolve, 40));
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const row = (label: string) =>
    [...root.querySelectorAll<HTMLElement>('.hx-settings-item')].find(
      (item) => item.querySelector('label')?.textContent?.trim() === label,
    )!;
  const input = (label: string) => row(label).querySelector('input')!;
  const error = (label: string) => row(label).querySelector('.hx-field-error')!.textContent!.trim();
  const save = () => root.querySelector<HTMLButtonElement>('.hx-settings-save')!;

  async function change(label: string, value: string): Promise<void> {
    input(label).value = value;
    input(label).dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: SAMPLE_SERVER_DELAY, useValue: 10 },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(SettingsServerDemo);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    fixture.detectChanges();
  });

  afterEach(() => root.remove());

  it('says that it loads until the server answers', async () => {
    expect(root.textContent).toContain('Loading the settings…');
    expect(root.querySelector('hx-settings-view')).toBeNull();

    await answer();

    expect(input('Name').value).toBe('Acme');
  });

  it('locks the delete protection and says why', async () => {
    await answer();

    expect(input('Delete protection').disabled).toBe(true);
    expect(row('Delete protection').textContent).toContain('Only an owner can change this.');
  });

  it('shows a refused save at the row and the section, and focuses the row', async () => {
    await answer();
    await change('Address', 'admin');
    save().click();
    await answer();

    expect(error('Address')).toBe('The address "admin" is reserved.');
    expect(root.textContent).toContain('The server did not take the change.');
    expect(document.activeElement).toBe(input('Address'));

    await change('Address', 'acme-eu');
    expect(error('Address')).toBe('');
    save().click();
    await answer();
    expect(save().disabled).toBe(true);
    expect(input('Address').value).toBe('acme-eu');
    expect(root.textContent).not.toContain('The server did not take the change.');
  });

  it('shows a refused value that is saved at once at its row, and goes back', async () => {
    await answer();
    const days = input('Keep data for (days)');
    days.value = '400';
    days.dispatchEvent(new Event('input'));
    days.dispatchEvent(new Event('blur'));
    await answer();

    expect(error('Keep data for (days)')).toBe('Your plan keeps 365 days at most.');
    expect(input('Keep data for (days)').value).toBe('90');
  });

  it('follows a change by someone else', async () => {
    await answer();
    [...root.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('as someone else'))!
      .click();
    await fixture.whenStable();

    expect(input('Name').value).toBe('Acme Europe');
    expect(save().disabled).toBe(true);
  });
});
