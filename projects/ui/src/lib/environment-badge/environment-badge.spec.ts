import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxEnvironmentBadge } from './environment-badge';

describe('HxEnvironmentBadge', () => {
  let fixture: ComponentFixture<HxEnvironmentBadge>;
  let el: HTMLElement;

  function show(environment: unknown): void {
    fixture.componentRef.setInput('environment', environment);
    fixture.detectChanges();
  }
  const tag = () => el.querySelector('.hx-tag') as HTMLElement;
  const icon = () => el.querySelector('svg')?.getAttribute('data-icon') ?? null;

  beforeEach(async () => {
    fixture = TestBed.createComponent(HxEnvironmentBadge);
    el = fixture.nativeElement;
    fixture.componentRef.setInput('environment', 'development');
    await fixture.whenStable();
  });

  it.each([
    ['development', 'Development', 'success'],
    ['testing', 'Testing', 'info'],
    ['staging', 'Staging', 'warn'],
    ['production', 'Production', 'danger'],
  ])('shows %s with its label, severity and own SVG icon', (environment, label, severity) => {
    show(environment);
    expect(el.textContent?.trim()).toBe(label);
    expect(tag().classList.contains(`hx-tag-${severity}`)).toBe(true);
    expect(tag().classList.contains('hx-tag-rounded')).toBe(true);
    expect(icon()).toBe(environment);
    expect(el.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('svg path')).not.toBeNull();
    expect(el.querySelector('i, .pi')).toBeNull();
  });

  it('shows a custom label and severity without an icon', () => {
    show({ label: 'Canary', severity: 'warn' });
    expect(tag().classList.contains('hx-tag-warn')).toBe(true);
    expect(el.textContent?.trim()).toBe('Canary');
    expect(el.querySelector('svg')).toBeNull();
  });

  it.each(['nonsense', 'constructor', 'toString', '__proto__', 'hasOwnProperty', ''])(
    'reads Unknown for %j',
    (environment) => {
      show(environment);
      expect(el.textContent?.trim()).toBe('Unknown');
      expect(tag().classList.contains('hx-tag-info')).toBe(true);
      expect(icon()).toBe('unknown');
    },
  );

  it('renders no label element for an empty custom label', () => {
    show({ label: '', severity: 'warn' });
    expect(el.querySelector('.hx-environment-badge-label')).toBeNull();
    expect(el.textContent?.trim()).toBe('');
  });

  it('switches between custom and known values', () => {
    show({ label: 'Canary', severity: 'error' });
    expect(tag().classList.contains('hx-tag-danger')).toBe(true);
    expect(icon()).toBeNull();

    show('production');
    expect(el.textContent?.trim()).toBe('Production');
    expect(icon()).toBe('production');

    show({ label: 'Back', severity: 'success' });
    expect(el.textContent?.trim()).toBe('Back');
    expect(tag().classList.contains('hx-tag-success')).toBe(true);
    expect(tag().classList.contains('hx-tag-danger')).toBe(false);
    expect(icon()).toBeNull();
  });
});
