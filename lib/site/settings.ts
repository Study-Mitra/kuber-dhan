import { getSettingsOverride } from '@/lib/cms/store';
import { DEFAULT_SETTINGS, SETTING_FIELDS, type SiteSettings } from '@/lib/site/fields';

export type { SiteSettings };

export async function getSiteSettings(): Promise<SiteSettings> {
  const saved = await getSettingsOverride();
  const merged = { ...DEFAULT_SETTINGS };
  for (const { key, optional } of SETTING_FIELDS) {
    const value = saved?.[key];
    // An optional field saved empty stays empty (that hides its icon); a required one falls back to the default.
    if (typeof value === 'string' && (optional || value.trim())) merged[key] = value.trim();
  }
  return merged;
}
