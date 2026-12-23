import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { provideHighlightOptions } from 'ngx-highlightjs';
import { DEMO_ROUTES, SECTION_ROUTES } from '../../../../../../site/src/lib/demo-links';
import { InputDemo } from './input-demo';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class Host {}

describe('InputDemo sections', () => {
  const scrolled: string[] = [];
  const original = Element.prototype.scrollIntoView;

  beforeEach(() => {
    scrolled.length = 0;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.id);
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'uikit/input', component: InputDemo }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideHighlightOptions({
          coreLibraryLoader: () => import('highlight.js/lib/core'),
          languages: { xml: () => import('highlight.js/lib/languages/xml') },
        }),
      ],
    });
  });

  afterEach(() => (Element.prototype.scrollIntoView = original));

  async function open(url: string) {
    const fixture = TestBed.createComponent(Host);
    // In the document, so that focus works.
    document.body.append(fixture.nativeElement);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const linkOf = (el: HTMLElement, id: string) =>
    el.querySelector<HTMLAnchorElement>(`nav a[href="/uikit/input#${id}"]`)!;

  it('has one section with a heading for every component the docs map to the page', async () => {
    const { el } = await open('/uikit/input');

    expect(SECTION_ROUTES).toContain('uikit/input');
    const missing = DEMO_ROUTES['uikit/input'].filter((id) => {
      const sections = el.querySelectorAll(`[id="${id}"]`);
      return sections.length !== 1 || !sections[0].querySelector('h2');
    });
    expect(missing).toEqual([]);
  });

  it('lists a link to each of these sections', async () => {
    const { el } = await open('/uikit/input');

    const hrefs = [...el.querySelectorAll('nav a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toHaveLength(DEMO_ROUTES['uikit/input'].length);
    expect(new Set(hrefs)).toEqual(
      new Set(DEMO_ROUTES['uikit/input'].map((id) => `/uikit/input#${id}`)),
    );
  });

  it('scrolls to and focuses the section of the address on a first load', async () => {
    const { el } = await open('/uikit/input#rating');

    expect(scrolled).toEqual(['rating']);
    expect(document.activeElement).toBe(el.querySelector('#rating'));
  });

  it('scrolls nowhere without a fragment or with an unknown one', async () => {
    await open('/uikit/input#nope"]');

    expect(scrolled).toEqual([]);
  });

  it('jumps by a link of the list, and again on the link of the current section', async () => {
    const { fixture, el } = await open('/uikit/input');

    linkOf(el, 'slider').click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/uikit/input#slider');
    expect(scrolled).toEqual(['slider']);

    linkOf(el, 'slider').click();
    await fixture.whenStable();
    expect(scrolled).toEqual(['slider', 'slider']);
  });
});
