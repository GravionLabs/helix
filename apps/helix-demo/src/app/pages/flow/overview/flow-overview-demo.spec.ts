import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { FlowOverviewDemo } from './flow-overview-demo';

describe('FlowOverviewDemo', () => {
  let fixture: ComponentFixture<FlowOverviewDemo>;
  let root: HTMLElement;

  beforeEach(async () => {
    // jsdom has neither.
    globalThis.ResizeObserver ??= class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    };
    globalThis.matchMedia ??= (query: string) =>
      ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as never;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
    fixture = TestBed.createComponent(FlowOverviewDemo);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  const flow = () => root.querySelector('hx-flow')!;

  it('has a loop, a self loop, a current step and a failed step', () => {
    expect(flow().querySelector('[data-route="back"]')).not.toBeNull();
    expect(flow().querySelector('[data-route="self"]')).not.toBeNull();
    expect(flow().querySelector('.hx-flow-node[data-state="current"]')).not.toBeNull();
    expect(flow().querySelector('.hx-flow-node[data-state="failed"]')).not.toBeNull();
  });

  it('shows the chosen step', async () => {
    flow().querySelector<HTMLElement>('[data-node-id="test"]')!.click();
    await fixture.whenStable();
    expect(root.textContent).toContain('Chosen: Test');
    expect(flow().querySelector('[data-node-id="test"]')!.getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('shows the chosen line, and nothing after a click on the background', async () => {
    flow().querySelector<HTMLElement>('[aria-label="Test to Build, fix, current"]')!.click();
    await fixture.whenStable();
    expect(root.textContent).toContain('Chosen: Test to Build (fix)');
    flow().querySelector<HTMLElement>('.hx-flow-viewport')!.click();
    await fixture.whenStable();
    expect(root.textContent).toContain('Chosen: none');
  });
});
