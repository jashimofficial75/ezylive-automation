import { BasePage } from './BasePage';

export class SignupPage extends BasePage {
  readonly path = '/signup';
  readonly firstName = this.page.locator('#firstName');
  readonly lastName = this.page.locator('#lastName');
  readonly email = this.page.locator('#email');
  readonly password = this.page.locator('#password');
  readonly createFreeAccount = this.page.getByRole('button', { name: 'Create free account' });
  readonly signIn = this.page.getByRole('link', { name: 'Sign in' });

  // Email-verification step (apps/dashboard: POST /auth/signup/send-code first).
  readonly codeInput = this.page.getByPlaceholder('000000');
  readonly verifyAndCreateAccount = this.page.getByRole('button', {
    name: 'Verify & create account',
  });

  async fillDetails(details: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) {
    await this.firstName.fill(details.firstName);
    await this.lastName.fill(details.lastName);
    await this.email.fill(details.email);
    await this.password.fill(details.password);
  }

  async submitDetails() {
    await this.createFreeAccount.click();
  }

  async enterCode(code: string) {
    await this.codeInput.fill(code);
    await this.verifyAndCreateAccount.click();
  }
}

export class LoginPage extends BasePage {
  readonly path = '/login';
  readonly email = this.page.locator('#email');
  readonly password = this.page.locator('#password');
  readonly signInButton = this.page.getByRole('button', { name: 'Sign in' });
  readonly signUpLink = this.page.getByRole('link', { name: 'Sign up' });
  readonly forgotPasswordLink = this.page.getByRole('link', { name: 'Forgot password?' });

  async login(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.signInButton.click();
  }
}
