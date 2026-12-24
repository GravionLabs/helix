import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxConfiguratorAction } from './configurator-action';

describe('HxConfiguratorAction', () => {
  let fixture: ComponentFixture<HxConfiguratorAction>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxConfiguratorAction],
    }).compileComponents();

    fixture = TestBed.createComponent(HxConfiguratorAction);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render palette button', () => {
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('button');
    expect(btn).toBeTruthy();
    expect(btn.classList.contains('layout-topbar-action-highlight')).toBe(true);
  });
});
