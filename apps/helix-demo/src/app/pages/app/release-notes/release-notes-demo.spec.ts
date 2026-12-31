import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHighlightOptions } from 'ngx-highlightjs';
import appRoutes from '../app.routes';
import { ReleaseNotesDemo } from './release-notes-demo';

describe('ReleaseNotesDemo', () => {
  let fixture: ComponentFixture<ReleaseNotesDemo>;

  const versions = () =>
    [...document.querySelectorAll('[role="dialog"] h3')].map((h) => h.textContent);
  const click = (root: ParentNode, selector: string) => {
    root.querySelector<HTMLButtonElement>(selector)!.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        // the providers of the route, as the demo runs them
        ...appRoutes.find((r) => r.path === 'release-notes')!.providers!,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(ReleaseNotesDemo);
    fixture.detectChanges();
  });

  it('opens the dialog with the sample notes', async () => {
    click(fixture.nativeElement as HTMLElement, 'button.show');
    await vi.waitFor(() => expect(versions()).toEqual(['1.4.0', '1.3.0']), 3000);
  });

  it('offers the notes in a message after the update', async () => {
    click(fixture.nativeElement as HTMLElement, 'button.announce');
    const toast = await vi.waitFor(() => {
      const item = document.querySelector('hx-toast-item');
      expect(item?.textContent).toContain('Updated to version 1.4.0');
      return item!;
    });
    [...toast.querySelectorAll('button')]
      .find((b) => b.textContent.trim() === "What's new")!
      .click();
    await vi.waitFor(() => expect(versions()).toEqual(['1.4.0', '1.3.0']), 3000);
  });
});
