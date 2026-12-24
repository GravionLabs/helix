import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { HxNavLink } from '../../landing-model';
import { HxTopbarWidget } from './topbar-widget';

describe('HxTopbarWidget', () => {
  let component: HxTopbarWidget;
  let fixture: ComponentFixture<HxTopbarWidget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxTopbarWidget],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxTopbarWidget);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have 4 default navLinks', () => {
    expect(component.navLinks().length).toBe(4);
  });

  it('default navLinks should include Home, Features, Highlights, Pricing', () => {
    const labels = component.navLinks().map((l) => l.label);
    expect(labels).toContain('Home');
    expect(labels).toContain('Features');
    expect(labels).toContain('Highlights');
    expect(labels).toContain('Pricing');
  });

  it('should have default loginLabel "Login"', () => {
    expect(component.loginLabel()).toBe('Login');
  });

  it('should have default registerLabel "Register"', () => {
    expect(component.registerLabel()).toBe('Register');
  });

  it('should reflect custom navLinks input', () => {
    const navLinks: HxNavLink[] = [{ label: 'About', route: '/about', fragment: 'about' }];
    fixture.componentRef.setInput('navLinks', navLinks);
    fixture.detectChanges();
    expect(component.navLinks().length).toBe(1);
    expect(component.navLinks()[0].label).toBe('About');
  });
});
