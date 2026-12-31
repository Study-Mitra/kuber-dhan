'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { getRevision } from '@/lib/cms/revisions';
import { saveRegionHtml, savePageSeo, saveSiteValues } from '@/lib/cms/save';
import { getBasePage } from '@/lib/content';
import { SETTING_FIELDS } from '@/lib/site/fields';

export type RestoreResult = { ok: true } | { ok: false; error: string };

const BROKEN = { ok: false, error: 'This saved version cannot be restored.' } as const;

export async function restoreRevision(id: string): Promise<RestoreResult> {
  const email = (await getSession())?.email;
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };

  const rev = await getRevision(id);
  if (!rev) return { ok: false, error: 'This saved version no longer exists.' };
  const { kind, key, field, value } = rev;

  if (kind === 'page') {
    if (!getBasePage(key)) return BROKEN;
    if (field === 'main' && typeof value === 'string') await saveRegionHtml(key, 'main', value, email);
    else if (field === 'seo' && value && typeof value === 'object') {
      const { title, description } = value as { title?: unknown; description?: unknown };
      if (typeof title !== 'string' || typeof description !== 'string') return BROKEN;
      await savePageSeo(key, { title, description }, email);
    } else return BROKEN;
  } else if (kind === 'chrome' && field === 'html' && (key === 'header' || key === 'footer') && typeof value === 'string') {
    await saveRegionHtml(key, key, value, email);
  } else if (kind === 'settings' && field === 'values' && value && typeof value === 'object') {
    const saved = value as Record<string, unknown>;
    const values: Record<string, string> = {};
    for (const { key: name } of SETTING_FIELDS) if (typeof saved[name] === 'string') values[name] = saved[name];
    await saveSiteValues(values, email);
  } else return BROKEN;

  revalidatePath('/', 'layout');
  revalidatePath('/admin/history');
  return { ok: true };
}
