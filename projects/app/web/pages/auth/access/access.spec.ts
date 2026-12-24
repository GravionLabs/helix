import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxAccess } from './access';

describe('HxAccess', () => {
  let component: HxAccess;
  let fixture: ComponentFixture<HxAccess>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxAccess],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxAccess);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default title "Access Denied"', () => {
    expect(component.title()).toBe('Access Denied');
  });

  it('should have default message', () => {
    expect(component.message()).toBeTruthy();
  });

  it('should have default buttonLabel "Go to Dashboard"', () => {
    expect(component.buttonLabel()).toBe('Go to Dashboard');
  });

  it('should have default buttonRoute "/"', () => {
    expect(component.buttonRoute()).toBe('/');
  });

  it('should reflect custom title input', () => {
    fixture.componentRef.setInput('title', 'Forbidden');
    fixture.detectChanges();
    expect(component.title()).toBe('Forbidden');
  });
});
