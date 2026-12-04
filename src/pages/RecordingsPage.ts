import { BasePage } from './BasePage';

export type RecordingsView = 'sessions' | 'files' | 'trash';

const VIEW_LABEL: Record<RecordingsView, string> = {
  sessions: 'Sessions by broadcast',
  files: 'All files',
  trash: 'Trash',
};

export class RecordingsPage extends BasePage {
  readonly path = '/recordings';
  readonly heading = this.page.getByRole('heading', { name: 'Recordings' });

  /** The antd Segmented view switch renders one radio per view. */
  viewSwitch(view: RecordingsView) {
    return this.page.getByRole('radio', { name: VIEW_LABEL[view] });
  }

  urlFor(view: RecordingsView) {
    return view === 'sessions' ? this.path : `${this.path}?view=${view}`;
  }
}
