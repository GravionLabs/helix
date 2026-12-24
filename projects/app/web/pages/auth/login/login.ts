import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HxButton, HxCheckbox, HxField, HxInput, HxPassword } from '@gravionlabs/helix-ui';
import { HxFloatingConfigurator } from '../../../configurator/floating-configurator';

export interface HxLoginCredentials {
  email: string;
  password: string;
  rememberMe: boolean;
}

@Component({
  selector: 'hx-login, helix-login',
  host: { class: 'hx-login' },
  imports: [
    HxButton,
    HxCheckbox,
    HxField,
    HxInput,
    HxPassword,
    FormsModule,
    RouterModule,
    HxFloatingConfigurator,
  ],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxLogin {
  title = input('Welcome!');
  subtitle = input('Sign in to continue');
  submitLabel = input('Sign In');
  forgotPasswordLabel = input('Forgot password?');

  login = output<HxLoginCredentials>();
  forgotPassword = output<void>();

  email = '';
  password = '';
  checked = false;

  onSubmit(): void {
    this.login.emit({ email: this.email, password: this.password, rememberMe: this.checked });
  }

  onForgotPassword(): void {
    this.forgotPassword.emit();
  }
}
