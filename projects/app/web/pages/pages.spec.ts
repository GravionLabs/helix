import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxFloatingConfigurator } from '../configurator/floating-configurator';
import { HxConfiguratorAction } from '../topbar/configurator-action';
import { hxAuthRoutes } from './auth/auth-routes';
import { HxAccess } from './auth/access/access';
import { HxError } from './auth/error/error';
import { HxLogin } from './auth/login/login';
import { HxFeaturesWidget } from './landing/components/features-widget/features-widget';
import { HxHighlightsWidget } from './landing/components/highlights-widget/highlights-widget';
import { HxLanding } from './landing/landing';
import { HxNotfound } from './notfound/notfound';

/** Any class of PrimeIcons: `pi` itself or `pi-…`. */
const PRIME_ICONS = '[class~="pi"], [class^="pi-"], [class*=" pi-"]';

describe('the icons of the pages and the configurator', () => {
  it.each<[Type<unknown>]>([
    [HxAccess],
    [HxError],
    [HxLogin],
    [HxLanding],
    [HxNotfound],
    [HxFloatingConfigurator],
    [HxConfiguratorAction],
  ])('are inline SVG, no class of PrimeIcons: %o', async (component) => {
    await TestBed.configureTestingModule({ providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(component);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('svg')).not.toBeNull();
    expect([...root.querySelectorAll(PRIME_ICONS)]).toEqual([]);
    const empty = [...root.querySelectorAll('hx-web-icon')].filter(
      (icon) => !icon.querySelector('svg'),
    );
    expect(empty).toEqual([]);
  });

  it.each<[Type<unknown>, string]>([
    [HxNotfound, 'suggestions'],
    [HxFeaturesWidget, 'features'],
    [HxHighlightsWidget, 'highlights'],
  ])('keep an icon an app passes in as a CSS class: %o', async (component, input) => {
    await TestBed.configureTestingModule({ providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(component);
    const item = { icon: 'pi pi-star', title: 't', description: 'd', route: '/' };
    fixture.componentRef.setInput(input, [item]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('i.pi.pi-star')).not.toBeNull();
  });

  it('are reached by the routes of hxAuthRoutes', () => {
    expect(hxAuthRoutes.map((route) => [route.path, route.component])).toEqual([
      ['access', HxAccess],
      ['error', HxError],
      ['login', HxLogin],
    ]);
  });
});
