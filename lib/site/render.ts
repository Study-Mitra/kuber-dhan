import { cache } from 'react';
import { getSiteSettings, type SiteSettings } from '@/lib/site/settings';
import { recolor } from '@/lib/site/theme';

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function tokenValues(s: SiteSettings): Record<string, string> {
  const digits = s.phone.replace(/\D/g, '');
  const mapsUrl = s.mapsLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.shortName} Society, ${s.address}`)}`;
  return {
    shortName: s.shortName,
    SHORTNAME: s.shortName.toUpperCase(),
    hindiName: s.hindiName,
    regNo: s.regNo,
    phone: s.phone,
    phoneTel: `+${digits}`,
    phoneDigits: digits,
    whatsappDigits: (s.whatsapp || s.phone).replace(/\D/g, ''),
    email: s.email,
    address: s.address,
    workingTime: s.workingTime,
    workingDays: s.workingDays,
    upi: s.upi,
    lunchText: s.lunchBreak ? `${s.lunchBreak} lunch break` : '',
    weeklyOffText: s.weeklyOff ? `Weekly off: ${s.weeklyOff}` : '',
    facebook: s.facebook,
    instagram: s.instagram,
    youtube: s.youtube,
    twitter: s.twitter,
    announcementText: s.announcementText,
    announcementButton: s.announcementButton,
    announcementUrl: s.announcementLink || mapsUrl,
    mapsUrl,
  };
}

/** Replace {{token}} placeholders with the current site settings. */
export function fillTokens(text: string, settings: SiteSettings, html: boolean): string {
  const values = tokenValues(settings);
  // A link whose setting is empty (e.g. no YouTube channel) is hidden by site.css instead of pointing nowhere.
  const linked = text.replace(/href="\{\{(\w+)\}\}"/g, (match, key: string) => (values[key] === '' ? 'href="#" data-kd-hidden=""' : match));
  return linked.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = values[key];
    if (value === undefined) return match;
    return html ? escapeHtml(value) : value;
  });
}

export type SiteRenderer = { html: (html: string) => string; text: (text: string) => string };

/** Per-request renderer: settings are read once, then every HTML region goes through it. */
export const getRenderer = cache(async (): Promise<SiteRenderer> => {
  const settings = await getSiteSettings();
  return {
    html: (h) => recolor(fillTokens(h, settings, true)),
    text: (t) => recolor(fillTokens(t, settings, false)),
  };
});
