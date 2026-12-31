import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { getDb } from '@/lib/mongodb';
import { clientIp } from '@/lib/request-ip';

const COLLECTION = 'loginAttempts';
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

type Attempt = { key: string; at: Date };

async function attempts() {
  return (await getDb()).collection<Attempt>(COLLECTION);
}

export async function attemptKey(email: string): Promise<string> {
  return createHash('sha256').update(`${email.trim().toLowerCase()}|${clientIp(await headers())}`).digest('hex');
}

/** Counts this attempt before the password is checked, so parallel requests cannot all slip under the limit. */
export async function recordAttempt(key: string): Promise<boolean> {
  const col = await attempts();
  await col.createIndex({ at: 1 }, { expireAfterSeconds: WINDOW_MS / 1000 });
  await col.insertOne({ key, at: new Date() });
  const since = new Date(Date.now() - WINDOW_MS);
  return (await col.countDocuments({ key, at: { $gte: since } })) > MAX_FAILURES;
}

export async function clearFailures(key: string): Promise<void> {
  await (await attempts()).deleteMany({ key });
}
