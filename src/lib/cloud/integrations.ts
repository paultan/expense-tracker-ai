import type { DestinationId, IntegrationId, ReportFormat } from './types';

export interface IntegrationDef {
  id: IntegrationId;
  name: string;
  vendor: string;
  kind: 'Spreadsheet' | 'Cloud storage' | 'Workspace' | 'Messaging';
  description: string;
  /** Brand-ish accent for the tile; generic icon, not a logo. */
  color: string;
  /** Permissions shown on the (simulated) consent screen. */
  scopes: string[];
  /** Default folder / channel / page the app writes into. */
  defaultTarget: string;
  /** Counts as an off-device backup for the sync indicator. */
  isBackup: boolean;
  /** Formats this destination accepts; the first is preferred. */
  formats: ReportFormat[];
  verb: string;
}

export const INTEGRATIONS: Record<IntegrationId, IntegrationDef> = {
  'google-sheets': {
    id: 'google-sheets',
    name: 'Google Sheets',
    vendor: 'Google',
    kind: 'Spreadsheet',
    description: 'Create a live spreadsheet with one tab per report section.',
    color: '#0f9d58',
    scopes: ['Create spreadsheets in your Google Drive', 'Edit only spreadsheets created by Expense Tracker'],
    defaultTarget: 'My Drive › Expense Tracker',
    isBackup: true,
    formats: ['csv'],
    verb: 'Create sheet',
  },
  'google-drive': {
    id: 'google-drive',
    name: 'Google Drive',
    vendor: 'Google',
    kind: 'Cloud storage',
    description: 'Save report files to a dedicated folder.',
    color: '#1a73e8',
    scopes: ['Create files in a folder named “Expense Tracker”', 'See files this app created'],
    defaultTarget: 'My Drive › Expense Tracker',
    isBackup: true,
    formats: ['csv', 'html', 'json', 'markdown'],
    verb: 'Save to Drive',
  },
  dropbox: {
    id: 'dropbox',
    name: 'Dropbox',
    vendor: 'Dropbox',
    kind: 'Cloud storage',
    description: 'Sync exports into an app folder on every device.',
    color: '#0061fe',
    scopes: ['Write files to Apps › Expense Tracker', 'View basic account info'],
    defaultTarget: 'Apps › Expense Tracker',
    isBackup: true,
    formats: ['csv', 'html', 'json', 'markdown'],
    verb: 'Upload to Dropbox',
  },
  onedrive: {
    id: 'onedrive',
    name: 'OneDrive',
    vendor: 'Microsoft',
    kind: 'Cloud storage',
    description: 'Keep reports next to your Excel workbooks.',
    color: '#0078d4',
    scopes: ['Read and write files in Apps › Expense Tracker', 'Sign you in and read your profile'],
    defaultTarget: 'Apps › Expense Tracker',
    isBackup: true,
    formats: ['csv', 'html', 'json', 'markdown'],
    verb: 'Upload to OneDrive',
  },
  notion: {
    id: 'notion',
    name: 'Notion',
    vendor: 'Notion',
    kind: 'Workspace',
    description: 'Publish reports as pages with native tables.',
    color: '#191919',
    scopes: ['Insert content into pages you choose', 'Read page titles to pick a parent'],
    defaultTarget: 'Finance › Expense reports',
    isBackup: false,
    formats: ['markdown'],
    verb: 'Publish to Notion',
  },
  slack: {
    id: 'slack',
    name: 'Slack',
    vendor: 'Slack',
    kind: 'Messaging',
    description: 'Post summaries to a channel, e.g. a monthly digest.',
    color: '#4a154b',
    scopes: ['Post messages as Expense Tracker', 'Upload files to channels you pick'],
    defaultTarget: '#household-budget',
    isBackup: false,
    formats: ['markdown'],
    verb: 'Post to Slack',
  },
};

export const INTEGRATION_ORDER: IntegrationId[] = ['google-sheets', 'google-drive', 'dropbox', 'onedrive', 'notion', 'slack'];

export const BUILTIN_DESTINATIONS: Record<'download' | 'email' | 'link', { name: string; description: string; verb: string }> = {
  download: { name: 'This device', description: 'Save a file to Downloads', verb: 'Download' },
  email: { name: 'Email', description: 'Send to one or more people', verb: 'Continue to email' },
  link: { name: 'Share link', description: 'Link + QR code, optional passphrase', verb: 'Create link' },
};

export function isIntegration(d: DestinationId): d is IntegrationId {
  return d in INTEGRATIONS;
}

const ALL_FORMATS: ReportFormat[] = ['csv', 'html', 'markdown', 'json'];

/** Formats a destination accepts (none for share links, which carry the report model itself). */
export function formatsFor(destination: DestinationId): ReportFormat[] {
  if (destination === 'link') return [];
  return isIntegration(destination) ? INTEGRATIONS[destination].formats : ALL_FORMATS;
}

export function destinationName(d: DestinationId): string {
  return isIntegration(d) ? INTEGRATIONS[d].name : BUILTIN_DESTINATIONS[d].name;
}
