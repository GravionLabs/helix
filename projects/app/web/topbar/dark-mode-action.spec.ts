import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HxDarkModeAction } from './dark-mode-action';

describe('HxDarkModeAction', () => {
  let component: HxDarkModeAction;
  let fixture: ComponentFixture<HxDarkModeAction>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxDarkModeAction],
    }).compileComponents();

    fixture = TestBed.createComponent(HxDarkModeAction);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle dark mode on click', () => {
    fixture.detectChanges();
    const theme = component['theme'];
    const initial = theme.dark();
    const button = fixture.nativeElement.querySelector('button');
    button.click();
    fixture.detectChanges();
    expect(theme.dark()).toBe(!initial);
  });
});
