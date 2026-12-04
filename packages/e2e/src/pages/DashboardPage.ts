import { BasePage } from './BasePage';

export class DashboardPage extends BasePage {
  readonly path = '/';
  readonly liveStreamCard = this.page.getByText('Live Stream', { exact: false });
  readonly broadcastTitleInput = this.page.getByPlaceholder('Enter broadcast title...');
  readonly createBroadcastButton = this.page.getByRole('button', { name: 'Create Broadcast' });
  readonly upcomingTab = this.page.getByRole('tab', { name: 'Upcoming' });

  async openCreateLiveStreamModal() {
    await this.liveStreamCard.first().click();
  }

  /** Create a Live Stream broadcast and wait for the redirect to /studio/<id>. */
  async createBroadcast(title: string) {
    await this.openCreateLiveStreamModal();
    await this.broadcastTitleInput.fill(title);
    await this.createBroadcastButton.click();
    await this.page.waitForURL(/\/studio\//, { timeout: 20_000 });
  }

  enterStudioButton(forTitle: string) {
    return this.page
      .getByRole('listitem')
      .filter({ hasText: forTitle })
      .getByRole('button', { name: 'Enter Studio' });
  }
}
