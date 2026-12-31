import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/mongodb';

const COLLECTION = 'adminUsers';
const BCRYPT_COST = 12;
const PASSWORD_LENGTH = 24;
const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export type AdminSummary = { email: string; createdAt: Date; updatedAt: Date };
export type AdminUserRecord = AdminSummary & { passwordChangedAt?: Date };

type AdminDoc = AdminUserRecord & { passwordHash: string };

const NO_HASH = { _id: 0, passwordHash: 0 } as const;

export function generatePassword(): string {
  return [...randomBytes(PASSWORD_LENGTH)].map((b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join('');
}

async function users() {
  return (await getDb()).collection<AdminDoc>(COLLECTION);
}

export async function listAdmins(): Promise<AdminSummary[]> {
  return (await users())
    .find({}, { projection: { _id: 0, email: 1, createdAt: 1, updatedAt: 1 } })
    .sort({ createdAt: 1 })
    .toArray();
}

export async function getUser(email: string): Promise<AdminUserRecord | null> {
  return (await users()).findOne({ email: email.trim().toLowerCase() }, { projection: NO_HASH });
}

export async function countAdmins(): Promise<number> {
  return (await users()).countDocuments();
}

/** Throws a duplicate-key error (code 11000) when the email already exists. */
export async function createAdmin(email: string): Promise<string> {
  const password = generatePassword();
  const now = new Date();
  await (await users()).insertOne({
    email: email.trim().toLowerCase(),
    passwordHash: await bcrypt.hash(password, BCRYPT_COST),
    createdAt: now,
    updatedAt: now,
    passwordChangedAt: now,
  });
  return password;
}

export type RemoveOutcome = 'removed' | 'missing' | 'last';

/** Deletes first, then re-checks the count, so two admins removing each other at once cannot leave none. */
export async function removeAdmin(email: string): Promise<RemoveOutcome> {
  const col = await users();
  const removed = await col.findOneAndDelete({ email: email.trim().toLowerCase() });
  if (!removed) return 'missing';
  if ((await col.countDocuments()) === 0) {
    await col.insertOne(removed);
    return 'last';
  }
  return 'removed';
}

export async function setPassword(email: string, newPassword: string): Promise<boolean> {
  const now = new Date();
  const res = await (await users()).updateOne(
    { email: email.trim().toLowerCase() },
    { $set: { passwordHash: await bcrypt.hash(newPassword, BCRYPT_COST), updatedAt: now, passwordChangedAt: now } }
  );
  return res.matchedCount === 1;
}
