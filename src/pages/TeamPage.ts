import { BasePage } from './BasePage';

export class TeamPage extends BasePage {
  readonly path = '/team';
  readonly heading = this.page.getByRole('heading', { name: 'Team' });
  readonly inviteMemberButton = this.page.getByRole('button', { name: 'Invite Member' });
  readonly inviteEmailInput = this.page.getByPlaceholder('colleague@example.com');
  readonly sendInvitationButton = this.page.getByRole('button', { name: 'Send Invitation' });
}
