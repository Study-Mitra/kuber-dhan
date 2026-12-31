'use server';

import { createSessionToken, getSession, setSessionCookie } from '@/lib/admin/auth';
import { verifyCredentials } from '@/lib/admin/login';
import { setPassword } from '@/lib/admin/users';

export type PasswordResult = { ok: true } | { ok: false; error: string };

const MIN_PASSWORD_LENGTH = 10;

export async function changePassword(_prev: PasswordResult | null, formData: FormData): Promise<PasswordResult> {
  const email = (await getSession())?.email;
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };

  const current = String(formData.get('current') ?? '');
  const next = String(formData.get('next') ?? '');
  const repeat = String(formData.get('repeat') ?? '');

  if (!current || !next || !repeat) return { ok: false, error: 'Fill in all three password boxes.' };
  if (!(await verifyCredentials(email, current))) return { ok: false, error: 'Your current password is not correct.' };
  if (next.length < MIN_PASSWORD_LENGTH) return { ok: false, error: `The new password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (next !== repeat) return { ok: false, error: 'The two new passwords do not match.' };
  if (next === current) return { ok: false, error: 'The new password must be different from your current one.' };

  if (!(await setPassword(email, next))) return { ok: false, error: 'Your account no longer exists. Sign in again.' };
  // Other devices are signed out by the password change; keep this one signed in.
  await setSessionCookie(await createSessionToken(email));
  return { ok: true };
}
