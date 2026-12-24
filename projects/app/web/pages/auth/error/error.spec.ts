import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxError } from './error';

describe('HxError', () => {
  let component: HxError;
  let fixture: ComponentFixture<HxError>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxError],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxError);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default title "Error Occured"', () => {
    expect(component.title()).toBe('Error Occured');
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
    fixture.componentRef.setInput('title', '500 Internal Error');
    fixture.detectChanges();
    expect(component.title()).toBe('500 Internal Error');
  });
});
