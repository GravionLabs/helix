import { TestBed } from '@angular/core/testing';
import type { HxBreadcrumb } from './breadcrumb';
import { HX_BREADCRUMB } from './breadcrumb';

describe('HxBreadcrumb', () => {
  it('should be a valid type with label and optional route', () => {
    const crumb: HxBreadcrumb = { label: 'Home', route: '/' };
    expect(crumb.label).toBe('Home');
    expect(crumb.route).toBe('/');
  });

  it('should work without a route', () => {
    const crumb: HxBreadcrumb = { label: 'Current Page' };
    expect(crumb.label).toBe('Current Page');
    expect(crumb.route).toBeUndefined();
  });
});

describe('HX_BREADCRUMB', () => {
  it('should default to an empty array', () => {
    const breadcrumbs = TestBed.inject(HX_BREADCRUMB);
    expect(breadcrumbs).toEqual([]);
  });

  it('should return provided value when configured', () => {
    const provided: HxBreadcrumb[] = [{ label: 'Home', route: '/' }];
    TestBed.configureTestingModule({
      providers: [{ provide: HX_BREADCRUMB, useValue: provided }],
    });
    const breadcrumbs = TestBed.inject(HX_BREADCRUMB);
    expect(breadcrumbs).toEqual(provided);
  });
});
