export type SiteSettings = {
  shortName: string;
  hindiName: string;
  regNo: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapsLink: string;
  workingTime: string;
  workingDays: string;
  lunchBreak: string;
  weeklyOff: string;
  upi: string;
  facebook: string;
  instagram: string;
  youtube: string;
  twitter: string;
  announcementOn: string;
  announcementText: string;
  announcementButton: string;
  announcementLink: string;
};

export type SettingField = {
  key: keyof SiteSettings;
  label: string;
  group: 'Society' | 'Contact' | 'Office hours & payment' | 'Announcement bar' | 'Social media';
  hint?: string;
  optional?: boolean;
  url?: boolean;
  link?: boolean;
  choices?: { value: string; label: string }[];
};

export const SETTING_FIELDS: SettingField[] = [
  { key: 'shortName', group: 'Society', label: 'Society name', hint: 'Short name only, e.g. "Kuber Dhan". The text already continues with "Co-operative (Urban) Thrift & Credit Society".' },
  { key: 'hindiName', group: 'Society', label: 'Name in Hindi' },
  { key: 'regNo', group: 'Society', label: 'Registration number' },
  { key: 'phone', group: 'Contact', label: 'Phone', hint: 'With country code, e.g. +91-8800705156. Used for the call buttons.' },
  { key: 'whatsapp', group: 'Contact', label: 'WhatsApp number', hint: 'Leave empty to use the phone number above.', optional: true },
  { key: 'email', group: 'Contact', label: 'Email' },
  { key: 'address', group: 'Contact', label: 'Office address' },
  { key: 'mapsLink', group: 'Contact', label: 'Google Maps link', hint: 'Open the office in Google Maps, click Share, copy the link and paste it here. Leave empty to search by address.', optional: true, url: true },
  { key: 'workingTime', group: 'Office hours & payment', label: 'Working hours', hint: 'e.g. 10 AM to 8 PM' },
  { key: 'workingDays', group: 'Office hours & payment', label: 'Working days', hint: 'e.g. Monday to Sunday' },
  { key: 'lunchBreak', group: 'Office hours & payment', label: 'Lunch break', hint: 'e.g. 2 PM to 3 PM. Leave empty to hide.', optional: true },
  { key: 'weeklyOff', group: 'Office hours & payment', label: 'Weekly off', hint: 'e.g. Tuesday. Leave empty to hide.', optional: true },
  { key: 'upi', group: 'Office hours & payment', label: 'UPI ID', hint: 'Shown in the footer as "UPI: …", e.g. kuberdhan@sbi.' },
  { key: 'announcementOn', group: 'Announcement bar', label: 'Show announcement bar', hint: 'The bar at the top of every page.', choices: [{ value: 'on', label: 'Show' }, { value: 'off', label: 'Hide' }] },
  { key: 'announcementText', group: 'Announcement bar', label: 'Message' },
  { key: 'announcementButton', group: 'Announcement bar', label: 'Button text' },
  { key: 'announcementLink', group: 'Announcement bar', label: 'Button link', hint: 'e.g. /membership/ or https://… Leave empty to open the office on Google Maps.', optional: true, link: true },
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
  mapsLink: '',
  workingTime: '10 AM to 8 PM',
  workingDays: 'Monday to Sunday',
  lunchBreak: '2 PM to 3 PM',
  weeklyOff: 'Tuesday',
  upi: 'ask at our office',
  facebook: 'https://www.facebook.com/p/Kuber-Dhan-Co-op-Thrift-Credit-Society-Ltd-100091899205364/',
  instagram: '',
  youtube: '',
  twitter: '',
  announcementOn: 'on',
  announcementText: 'Every new member gets a free gift from Kuber Dhan Society',
  announcementButton: 'Visit Us',
  announcementLink: '',
};
