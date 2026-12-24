import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HxEmptyState } from './empty-state';

@Component({
  imports: [HxEmptyState],
  template: `
    <hx-empty-state id="page" icon="pi pi-inbox" title="No invoices yet" description="Invoices you create appear here.">
      <button type="button">New invoice</button>
    </hx-empty-state>
    <hx-empty-state id="small" title="Nothing found" size="small" [headingLevel]="4" />
    <helix-empty-state title="Old name" />
  `,
})
class Host {}

describe('HxEmptyState', () => {
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('renders icon, heading, description and the projected action', () => {
    const page = el.querySelector('#page') as HTMLElement;
    expect(page.querySelector('.hx-empty-state-icon i')?.className).toBe('pi pi-inbox');
    expect(page.querySelector('h3')?.textContent).toBe('No invoices yet');
    expect(page.querySelector('.hx-empty-state-description')?.textContent).toBe(
      'Invoices you create appear here.',
    );
    expect(page.querySelector('.hx-empty-state-actions button')?.textContent).toBe('New invoice');
    expect(page.classList.contains('hx-empty-state-small')).toBe(false);
  });

  it('has a small size and a heading level', () => {
    const small = el.querySelector('#small') as HTMLElement;
    expect(small.classList.contains('hx-empty-state-small')).toBe(true);
    expect(small.querySelector('h4')?.textContent).toBe('Nothing found');
    expect(small.querySelector('.hx-empty-state-icon')).toBeNull();
    expect(small.querySelector('.hx-empty-state-description')).toBeNull();
  });

  it('answers to the selector of helix-shell', () => {
    const old = el.querySelector('helix-empty-state') as HTMLElement;
    expect(old.classList.contains('hx-empty-state')).toBe(true);
    expect(old.textContent).toContain('Old name');
  });

  it('uses no paragraph, so an unlayered paragraph rule of an app does not move the parts', () => {
    expect(el.querySelector('p')).toBeNull();
  });
});
