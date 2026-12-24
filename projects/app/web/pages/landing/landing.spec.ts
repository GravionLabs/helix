import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxLanding } from './landing';

describe('HxLanding', () => {
  let component: HxLanding;
  let fixture: ComponentFixture<HxLanding>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxLanding],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxLanding);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
