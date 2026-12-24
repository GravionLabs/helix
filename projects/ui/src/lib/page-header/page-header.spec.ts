import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxPageHeader } from './page-header';

@Component({
  imports: [HxPageHeader],
  template: `
    <hx-page-header title="Invoices" subtitle="Open and paid" [breadcrumb]="crumbs" [home]="{ icon: 'pi pi-home', routerLink: '/' }">
      <button hxPageActions type="button">New</button>
    </hx-page-header>
    <helix-page-header title="Old name">
      <button helixPageActions type="button">Old action</button>
    </helix-page-header>
    <hx-page-header id="plain" title="Plain" [headingLevel]="2" />
  `,
})
class Host {
  crumbs = [{ label: 'Finance', routerLink: '/finance' }, { label: 'Invoices' }];
}

describe('HxPageHeader', () => {
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('renders the title as an h1, the subtitle and the breadcrumb', () => {
    const header = el.querySelector('hx-page-header') as HTMLElement;
    expect(header.querySelector('h1')?.textContent).toBe('Invoices');
    expect(header.querySelector('.hx-page-header-subtitle')?.textContent).toBe('Open and paid');
    const crumbs = [...header.querySelectorAll('.hx-breadcrumb-link')].map((c) =>
      c.textContent?.trim(),
    );
    expect(crumbs).toEqual(['', 'Finance', 'Invoices']);
    expect(header.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('Invoices');
  });

  it('answers to the selector and the action slot of helix-shell', () => {
    const old = el.querySelector('helix-page-header') as HTMLElement;
    expect(old.classList.contains('hx-page-header')).toBe(true);
    expect(old.querySelector('h1')?.textContent).toBe('Old name');
    expect(old.querySelector('.hx-page-header-actions button')?.textContent).toBe('Old action');
  });

  it('uses no paragraph, so an unlayered paragraph rule of an app does not move the parts', () => {
    expect(el.querySelector('p')).toBeNull();
  });

  it('projects the actions', () => {
    const actions = el.querySelector('hx-page-header .hx-page-header-actions') as HTMLElement;
    expect(actions.querySelector('button')?.textContent).toBe('New');
  });

  it('uses the heading level and leaves out the breadcrumb when there is none', () => {
    const plain = el.querySelector('#plain') as HTMLElement;
    expect(plain.querySelector('h2')?.textContent).toBe('Plain');
    expect(plain.querySelector('h1')).toBeNull();
    expect(plain.querySelector('hx-breadcrumb')).toBeNull();
    expect(plain.querySelector('.hx-page-header-subtitle')).toBeNull();
  });
});
