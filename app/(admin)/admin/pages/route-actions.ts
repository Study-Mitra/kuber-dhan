'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { setPageHidden, setPagePath, type RouteResult } from '@/lib/cms/routes';

async function afterChange(result: RouteResult): Promise<RouteResult> {
  if (result.ok) {
    revalidatePath('/', 'layout');
    revalidatePath('/admin/pages');
  }
  return result;
}

export async function changePageAddress(slug: string, address: string | null): Promise<RouteResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: 'Your session expired. Sign in again.' };
  return afterChange(await setPagePath(slug, address, session.email));
}

export async function changePageHidden(slug: string, hidden: boolean): Promise<RouteResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: 'Your session expired. Sign in again.' };
  return afterChange(await setPageHidden(slug, hidden, session.email));
}
