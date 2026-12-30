'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { setStatus } from '@/lib/enquiries/store';
import { ENQUIRY_STATUSES, type EnquiryStatus } from '@/lib/enquiries/validate';

export type EnquiryResult = { ok: true } | { ok: false; error: string };

export async function setEnquiryStatus(id: string, status: string): Promise<EnquiryResult> {
  const email = (await getSession())?.email;
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };

  if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) return { ok: false, error: 'Unknown status.' };
  const found = await setStatus(id, status as EnquiryStatus, email);
  if (!found) return { ok: false, error: 'Enquiry not found.' };

  revalidatePath('/admin/enquiries');
  return { ok: true };
}
