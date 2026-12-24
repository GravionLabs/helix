import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HxLogin, type HxLoginCredentials } from './login';

describe('HxLogin', () => {
  let component: HxLogin;
  let fixture: ComponentFixture<HxLogin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HxLogin],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HxLogin);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default title "Welcome!"', () => {
    expect(component.title()).toBe('Welcome!');
  });

  it('should have default subtitle "Sign in to continue"', () => {
    expect(component.subtitle()).toBe('Sign in to continue');
  });

  it('should have default submitLabel "Sign In"', () => {
    expect(component.submitLabel()).toBe('Sign In');
  });

  it('should have default forgotPasswordLabel "Forgot password?"', () => {
    expect(component.forgotPasswordLabel()).toBe('Forgot password?');
  });

  it('should reflect custom title input', () => {
    fixture.componentRef.setInput('title', 'Login Now');
    fixture.detectChanges();
    expect(component.title()).toBe('Login Now');
  });

  it('onSubmit() should emit login output with email, password, rememberMe', () => {
    const emitted: HxLoginCredentials[] = [];
    component.login.subscribe((v: HxLoginCredentials) => emitted.push(v));

    component.email = 'test@example.com';
    component.password = 'secret';
    component.checked = true;
    component.onSubmit();

    expect(emitted.length).toBe(1);
    expect(emitted[0].email).toBe('test@example.com');
    expect(emitted[0].password).toBe('secret');
    expect(emitted[0].rememberMe).toBe(true);
  });

  it('onSubmit() should use checked=false when not set', () => {
    const emitted: HxLoginCredentials[] = [];
    component.login.subscribe((v: HxLoginCredentials) => emitted.push(v));

    component.email = 'user@example.com';
    component.password = 'pass';
    component.onSubmit();

    expect(emitted[0].rememberMe).toBe(false);
  });

  it('onForgotPassword() should emit forgotPassword output', () => {
    let emitted = false;
    component.forgotPassword.subscribe(() => (emitted = true));

    component.onForgotPassword();

    expect(emitted).toBe(true);
  });

  it('wires email, password and "Remember me" through hx-field', async () => {
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const fields = [...root.querySelectorAll('hx-field')];
    expect(fields).toHaveLength(3);
    expect(
      fields.map((field) => {
        const label = field.querySelector('label') as HTMLLabelElement;
        return [label.textContent?.trim(), label.htmlFor];
      }),
    ).toEqual([
      ['Email', 'email1'],
      ['Password', 'password1'],
      ['Remember me', 'rememberme1'],
    ]);
  });

  it('emits what was typed into the fields when the button is clicked', async () => {
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const emitted: HxLoginCredentials[] = [];
    component.login.subscribe((v) => emitted.push(v));
    const type = (id: string, value: string) => {
      const input = root.querySelector(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    type('email1', 'a@b.c');
    type('password1', 'pw');
    (root.querySelector('#rememberme1') as HTMLInputElement).click();
    (root.querySelector('button[hx-button][fluid]') as HTMLButtonElement).click();
    expect(emitted).toEqual([{ email: 'a@b.c', password: 'pw', rememberMe: true }]);
  });
});
