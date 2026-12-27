import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { FlowPipelineDemo } from './flow-pipeline-demo';

describe('FlowPipelineDemo', () => {
  let fixture: ComponentFixture<FlowPipelineDemo>;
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
    fixture = TestBed.createComponent(FlowPipelineDemo);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  const flows = () => [...root.querySelectorAll('hx-flow')];
  const all = (flow: Element, selector: string) => [...flow.querySelectorAll(selector)];

  it('has nine nodes of six kinds, a main way and five ways back, without states', () => {
    const [definition] = flows();
    expect(all(definition, '.hx-flow-node')).toHaveLength(9);
    const kinds = all(definition, '.hx-flow-kind').map((k) => k.textContent);
    expect(new Set(kinds).size).toBe(6);
    expect(all(definition, '[data-main]')).toHaveLength(7);
    expect(all(definition, '[data-route="back"]')).toHaveLength(5);
    expect(all(definition, '[data-state], .hx-flow-badge')).toHaveLength(0);
  });

  it('shows the same with states', () => {
    const [, run] = flows();
    expect(all(run, '.hx-flow-node[data-state]')).toHaveLength(9);
    expect(all(run, '[data-route="back"]')).toHaveLength(5);
  });
});
