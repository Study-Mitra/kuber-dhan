import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { ENQUIRY_STATUSES, type EnquiryInput, type EnquiryStatus } from '@/lib/enquiries/validate';

const ENQUIRIES = 'enquiries';
const LIST_LIMIT = 500;
const MAX_USER_AGENT = 300;

export type Enquiry = EnquiryInput & {
  _id?: ObjectId;
  source: string;
  status: EnquiryStatus;
  ipHash: string;
  userAgent: string;
  createdAt: Date;
  updatedAt: Date;
  updatedBy?: string;
};

export type EnquiryRow = Omit<Enquiry, '_id' | 'ipHash'> & { id: string };

export async function saveEnquiry(input: EnquiryInput, meta: { source: string; ipHash: string; userAgent: string }): Promise<void> {
  const db = await getDb();
  const now = new Date();
  await db.collection<Enquiry>(ENQUIRIES).insertOne({
    ...input,
    source: meta.source,
    status: 'new',
    ipHash: meta.ipHash,
    userAgent: meta.userAgent.slice(0, MAX_USER_AGENT),
    createdAt: now,
    updatedAt: now,
  });
}

export async function countRecentFromIp(ipHash: string, sinceMs: number): Promise<number> {
  const db = await getDb();
  return db.collection<Enquiry>(ENQUIRIES).countDocuments({ ipHash, createdAt: { $gte: new Date(Date.now() - sinceMs) } });
}

export async function listEnquiries(status?: EnquiryStatus): Promise<EnquiryRow[]> {
  const db = await getDb();
  const docs = await db
    .collection<Enquiry>(ENQUIRIES)
    .find(status ? { status } : {}, { projection: { ipHash: 0 } })
    .sort({ createdAt: -1 })
    .limit(LIST_LIMIT)
    .toArray();
  return docs.map(({ _id, ...rest }) => ({ ...rest, id: _id.toString() }));
}

export async function countByStatus(): Promise<Record<EnquiryStatus, number>> {
  const db = await getDb();
  const groups = await db
    .collection<Enquiry>(ENQUIRIES)
    .aggregate<{ _id: EnquiryStatus; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }])
    .toArray();
  const counts = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s, 0])) as Record<EnquiryStatus, number>;
  for (const g of groups) counts[g._id] = g.count;
  return counts;
}

export async function setStatus(id: string, status: EnquiryStatus, email: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const db = await getDb();
  const res = await db
    .collection<Enquiry>(ENQUIRIES)
    .updateOne({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date(), updatedBy: email } });
  return res.matchedCount === 1;
}
