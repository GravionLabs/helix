import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHxIpc } from '@gravionlabs/helix-tauri';
import { provideHxTheme } from '@gravionlabs/helix-ui';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { IpcDemo } from './ipc-demo';
import { IPC_DEMO_BACKEND, createIpcDemoBackend } from './ipc-sample';

describe('IpcDemo', () => {
  let fixture: ComponentFixture<IpcDemo>;
  let root: HTMLElement;

  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const click = async (id: string) => {
    root.querySelector<HTMLButtonElement>(`#${id}`)!.click();
    // the command is a plain promise chain: let it settle
    await new Promise((resolve) => setTimeout(resolve));
    await render();
  };
  const shown = (id: string) => root.querySelector(`#${id}`)?.textContent?.trim();

  beforeEach(async () => {
    const backend = createIpcDemoBackend();
    TestBed.configureTestingModule({
      providers: [
        provideHxTheme({ dark: false }),
        provideHxIpc({ sample: backend }),
        { provide: IPC_DEMO_BACKEND, useValue: backend },
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(IpcDemo);
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  it('shows the answer of a command', async () => {
    expect(shown('answer')).toBe('—');
    await click('greet');
    expect(shown('answer')).toBe('Hello, Helix!');
  });

  it('shows the code of the HxCommandError of a failing command', async () => {
    await click('fail');
    expect(shown('error-code')).toBe('not-found');
  });

  it('shows the value of an emitted event', async () => {
    await click('emit');
    expect(shown('tick')).toBe('1');
    await click('emit');
    expect(shown('tick')).toBe('2');
  });
});
