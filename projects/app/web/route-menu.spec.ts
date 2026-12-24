import type { ActivatedRouteSnapshot } from '@angular/router';
import type { HxRouteMenuItem } from './route-menu';
import { hxMenuLinksFrom, hxRoutesFrom } from './route-menu';

describe('HxRouteMenuItem breadcrumb', () => {
  it('should support static breadcrumb string', () => {
    const item: HxRouteMenuItem = {
      path: 'home',
      label: 'Home',
      breadcrumb: 'Home',
      component: class Foo {},
    };
    const routes = hxRoutesFrom([item]);
    expect(routes[0].data?.['breadcrumb']).toBe('Home');
  });

  it('should support function breadcrumb resolver', () => {
    const resolver = (route: ActivatedRouteSnapshot) => `Edit ${route.params['id']}`;
    const item: HxRouteMenuItem = {
      path: 'edit/:id',
      label: 'Edit',
      breadcrumb: resolver,
      component: class Foo {},
    };
    const routes = hxRoutesFrom([item]);
    expect(routes[0].data?.['breadcrumb']).toBe(resolver);
  });

  it('should not set breadcrumb data when not provided', () => {
    const item: HxRouteMenuItem = {
      path: 'home',
      label: 'Home',
      component: class Foo {},
    };
    const routes = hxRoutesFrom([item]);
    expect(routes[0].data?.['breadcrumb']).toBeUndefined();
  });

  it('should preserve existing data alongside breadcrumb', () => {
    const item: HxRouteMenuItem = {
      path: 'admin',
      label: 'Admin',
      breadcrumb: 'Admin',
      data: { title: 'Admin Page' },
      component: class Foo {},
    };
    const routes = hxRoutesFrom([item]);
    expect(routes[0].data?.['breadcrumb']).toBe('Admin');
    expect(routes[0].data?.['title']).toBe('Admin Page');
  });
});

describe('hxMenuLinksFrom breadcrumb', () => {
  it('should preserve breadcrumb in menu item data', () => {
    const items: HxRouteMenuItem[] = [{ path: 'home', label: 'Home', breadcrumb: 'Home' }];
    const result = hxMenuLinksFrom(items, '/app');
    expect(result[0].data?.['breadcrumb']).toBe('Home');
  });
});
