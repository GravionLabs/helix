import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxMobileMenuAction } from './mobile-menu-action';

describe('HxMobileMenuAction', () => {
  let fixture: ComponentFixture<HxMobileMenuAction>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxMobileMenuAction],
    }).compileComponents();

    fixture = TestBed.createComponent(HxMobileMenuAction);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render mobile menu button', () => {
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('button');
    expect(btn).toBeTruthy();
    expect(btn.classList.contains('layout-topbar-menu-button')).toBe(true);
  });
});
