import { BasePage } from './BasePage';

export class StudioPage extends BasePage {
  // Studio URLs are /studio/<room id> — callers navigate via DashboardPage.createBroadcast()
  // redirecting, not via goto(), so `path` is only a fallback / documents the route shape.
  readonly path = '/studio';
  readonly joinStudioButton = this.page.getByRole('button', { name: 'Join Studio' });

  roomTitle(title: string) {
    return this.page.getByText(title, { exact: false });
  }
}
