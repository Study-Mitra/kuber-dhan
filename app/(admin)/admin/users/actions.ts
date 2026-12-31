'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { countAdmins, createAdmin, getUser, removeAdmin, setPassword, generatePassword } from '@/lib/admin/users';

export type AddResult = { ok: true; email: string; password: string } | { ok: false; error: string };
export type RemoveResult = { ok: true } | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUPLICATE_KEY = 11000;

export async function addAdmin(formData: FormData): Promise<AddResult> {
  if (!(await getSession())) return { ok: false, error: 'Your session expired. Sign in again.' };

  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: 'Enter a valid email address.' };

  try {
    const password = await createAdmin(email);
    revalidatePath('/admin/users');
    return { ok: true, email, password };
  } catch (err) {
    if ((err as { code?: number }).code === DUPLICATE_KEY) return { ok: false, error: 'This email is already an admin.' };
    throw err;
  }
}

export async function removeAdminUser(email: string): Promise<RemoveResult> {
  const self = (await getSession())?.email;
  if (!self) return { ok: false, error: 'Your session expired. Sign in again.' };

  const target = email.trim().toLowerCase();
  if (target === self) return { ok: false, error: 'You cannot remove your own account.' };
  if ((await countAdmins()) <= 1) return { ok: false, error: 'There must be at least one admin.' };
  const outcome = await removeAdmin(target);
  if (outcome === 'missing') return { ok: false, error: 'This admin no longer exists.' };
  if (outcome === 'last') return { ok: false, error: 'You cannot remove the last admin.' };

  revalidatePath('/admin/users');
  return { ok: true };
}

export async function resetAdminPassword(email: string): Promise<AddResult> {
  const self = (await getSession())?.email;
  if (!self) return { ok: false, error: 'Your session expired. Sign in again.' };

  const target = email.trim().toLowerCase();
  if (target === self) return { ok: false, error: 'Change your own password from Your account.' };
  if (!(await getUser(target))) return { ok: false, error: 'This admin no longer exists.' };

  const password = generatePassword();
  if (!(await setPassword(target, password))) return { ok: false, error: 'This admin no longer exists.' };
  revalidatePath('/admin/users');
  return { ok: true, email: target, password };
}
