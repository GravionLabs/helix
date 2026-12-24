import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxTheme } from '@gravionlabs/helix-ui';
import { HxFloatingConfigurator } from './floating-configurator';

describe('HxFloatingConfigurator', () => {
  let component: HxFloatingConfigurator;
  let fixture: ComponentFixture<HxFloatingConfigurator>;
  let theme: HxTheme;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HxFloatingConfigurator],
      providers: [provideRouter([])],
    }).compileComponents();

    theme = TestBed.inject(HxTheme);
    theme.setMode('light');
    fixture = TestBed.createComponent(HxFloatingConfigurator);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const toggle = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('button[aria-label="Toggle dark mode"]');

  it('should have default float input as true', () => {
    expect(component.float()).toBe(true);
    expect(fixture.nativeElement.firstElementChild.classList).toContain('fixed');
  });

  it('is not fixed when float is false', async () => {
    fixture.componentRef.setInput('float', false);
    await fixture.whenStable();
    expect(fixture.nativeElement.firstElementChild.classList).not.toContain('fixed');
  });

  it('toggles dark mode and shows its icon as inline SVG', async () => {
    const icon = () => toggle().querySelector('svg path')?.getAttribute('d');
    const light = icon();
    toggle().click();
    await fixture.whenStable();
    expect(theme.dark()).toBe(true);
    expect(icon()).not.toBe(light);
    toggle().click();
    await fixture.whenStable();
    expect(theme.dark()).toBe(false);
    expect(icon()).toBe(light);
  });
});
