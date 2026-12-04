import { BasePage } from './BasePage';

export type DestinationPlatform = 'Facebook' | 'YouTube' | 'Twitch' | 'Custom RTMP';

export class DestinationsPage extends BasePage {
  readonly path = '/destinations';
  readonly heading = this.page.getByRole('heading', { name: 'Destinations' });
  // Rendered twice (page header + empty state) before any destination is connected.
  readonly connectPlatformButton = this.page
    .getByRole('button', { name: 'Connect Platform' })
    .first();
  readonly modalBackButton = this.page.getByRole('button', { name: 'Back' });

  platformChoice(platform: DestinationPlatform) {
    return this.page.getByRole('button', { name: platform });
  }

  async openConnectModal() {
    await this.connectPlatformButton.click();
  }
}
