import { BasePage } from './BasePage';

export class SettingsPage extends BasePage {
  readonly path = '/settings';
  readonly heading = this.page.getByRole('heading', { name: 'Settings' });
  // Only rendered for a Free-plan account (apps/dashboard/.../settings/page.tsx: `isFree`).
  readonly upgradeToUnlockText = this.page.getByText('Upgrade to unlock premium features.');
  // Only rendered for a PAID subscription (`{!isFree && ...}`) — never visible to a Free account.
  readonly managePaymentMethodButton = this.page.getByRole('button', {
    name: /Manage Payment Method|Update card/,
  });
}
