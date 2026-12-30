'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { saveSettings } from '@/lib/cms/store';
import { SETTING_FIELDS, type SiteSettings } from '@/lib/site/fields';

export type SettingsResult = { ok: true } | { ok: false; error: string };

export async function saveSiteSettings(values: SiteSettings): Promise<SettingsResult> {
  const email = (await getSession())?.email;
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };

  const clean: Record<string, string> = {};
  for (const { key, label, optional, url } of SETTING_FIELDS) {
    const value = String(values[key] ?? '').trim();
    if (!value && !optional) return { ok: false, error: `${label} cannot be empty.` };
    if (value && url && !/^https?:\/\/\S+$/.test(value)) return { ok: false, error: `${label} should start with https://` };
    clean[key] = value;
  }
  const phoneLike = /^[+\d][\d\s-]{7,}$/;
  if (!phoneLike.test(clean.phone)) return { ok: false, error: 'Phone should be digits, e.g. +91-8800705156.' };
  if (clean.whatsapp && !phoneLike.test(clean.whatsapp)) return { ok: false, error: 'WhatsApp number should be digits, e.g. +91-8800705156.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) return { ok: false, error: 'Email looks wrong.' };

  await saveSettings(clean, email);
  revalidatePath('/', 'layout');
  return { ok: true };
}
