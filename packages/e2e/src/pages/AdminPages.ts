import { BasePage } from './BasePage';

export class AdminLoginPage extends BasePage {
  readonly path = '/admin/login';
  readonly heading = this.page.getByRole('heading', { name: 'EzyLive admin' });
  readonly email = this.page.getByLabel('Email');
  readonly password = this.page.getByLabel('Password');
  readonly signInButton = this.page.getByRole('button', { name: 'Sign in' });
}
