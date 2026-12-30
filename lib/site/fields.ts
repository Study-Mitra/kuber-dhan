export type SiteSettings = {
  shortName: string;
  hindiName: string;
  regNo: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  facebook: string;
  instagram: string;
  youtube: string;
  twitter: string;
};

export type SettingField = {
  key: keyof SiteSettings;
  label: string;
  group: 'Society' | 'Contact' | 'Social media';
  hint?: string;
  optional?: boolean;
  url?: boolean;
};

export const SETTING_FIELDS: SettingField[] = [
  { key: 'shortName', group: 'Society', label: 'Society name', hint: 'Short name only, e.g. "Kuber Dhan". The text already continues with "Co-operative (Urban) Thrift & Credit Society".' },
  { key: 'hindiName', group: 'Society', label: 'Name in Hindi' },
  { key: 'regNo', group: 'Society', label: 'Registration number' },
  { key: 'phone', group: 'Contact', label: 'Phone', hint: 'With country code, e.g. +91-8800705156. Used for the call buttons.' },
  { key: 'whatsapp', group: 'Contact', label: 'WhatsApp number', hint: 'Leave empty to use the phone number above.', optional: true },
  { key: 'email', group: 'Contact', label: 'Email' },
  { key: 'address', group: 'Contact', label: 'Office address' },
  { key: 'facebook', group: 'Social media', label: 'Facebook page link', optional: true, url: true, hint: 'Leave any of these empty to hide that icon.' },
  { key: 'instagram', group: 'Social media', label: 'Instagram link', optional: true, url: true },
  { key: 'youtube', group: 'Social media', label: 'YouTube channel link', optional: true, url: true },
  { key: 'twitter', group: 'Social media', label: 'X (Twitter) link', optional: true, url: true },
];

// Defaults from the society's Facebook page and office signboard.
export const DEFAULT_SETTINGS: SiteSettings = {
  shortName: 'Kuber Dhan',
  hindiName: 'कुबेर धन',
  regNo: '10801',
  phone: '+91-8800705156',
  whatsapp: '',
  email: 'kuberdhansocietydelhi@gmail.com',
  address: 'E-32, Gali No. 1, Near Supershine Chowk, East Vinod Nagar, Delhi - 110091',
  facebook: 'https://www.facebook.com/p/Kuber-Dhan-Co-op-Thrift-Credit-Society-Ltd-100091899205364/',
  instagram: '',
  youtube: '',
  twitter: '',
};
