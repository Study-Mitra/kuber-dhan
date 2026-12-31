'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { replaceMenu, validateMenu, type MenuItem, type MenuKind } from '@/lib/cms/menu';
import { regionHtml, saveRegionHtml } from '@/lib/cms/save';

export type MenuResult = { ok: true } | { ok: false; error: string };

export async function saveMenu(which: MenuKind, items: MenuItem[]): Promise<MenuResult> {
  const email = (await getSession())?.email;
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };
  if (which !== 'header' && which !== 'footer') return { ok: false, error: 'Unknown menu.' };

  const clean: MenuItem[] = items.map((i) => ({
    label: String(i.label ?? '').trim(),
    href: String(i.href ?? '').trim(),
    children: which === 'header' ? (i.children ?? []).map((c) => ({ label: String(c.label ?? '').trim(), href: String(c.href ?? '').trim(), children: [] })) : [],
  }));
  const problem = validateMenu(clean, which);
  if (problem) return { ok: false, error: problem };

  const current = await regionHtml('index', which);
  if (current === null) return { ok: false, error: 'The menu could not be loaded. Try again.' };
  await saveRegionHtml('index', which, replaceMenu(current, which, clean), email);
  revalidatePath('/', 'layout');
  revalidatePath('/admin/menu');
  return { ok: true };
}
