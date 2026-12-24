import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxFooter } from './footer';
import type { HxFooterColumn } from './footer-model';

describe('HxFooter', () => {
  let component: HxFooter;
  let fixture: ComponentFixture<HxFooter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxFooter],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxFooter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default brandName "Helix"', () => {
    expect(component.brandName()).toBe('Helix');
  });

  it('should reflect custom brandName input', () => {
    fixture.componentRef.setInput('brandName', 'MY BRAND');
    fixture.detectChanges();
    expect(component.brandName()).toBe('MY BRAND');
  });

  it('should have default brandUrl', () => {
    expect(component.brandUrl()).toBe('https://gravionlabs.github.io/helix/');
  });

  it('should reflect custom brandUrl input', () => {
    fixture.componentRef.setInput('brandUrl', 'https://example.com');
    fixture.detectChanges();
    expect(component.brandUrl()).toBe('https://example.com');
  });

  it('should have default columns as empty array', () => {
    expect(component.columns()).toEqual([]);
  });

  it('should reflect custom columns input', () => {
    const columns: HxFooterColumn[] = [{ title: 'Company', links: [{ label: 'About' }] }];
    fixture.componentRef.setInput('columns', columns);
    fixture.detectChanges();
    expect(component.columns()).toEqual(columns);
  });
});
