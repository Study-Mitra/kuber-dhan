import { isDeepStrictEqual } from 'node:util';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';

export type RevisionKind = 'page' | 'chrome' | 'settings';
export type RevisionField = 'main' | 'seo' | 'html' | 'values';

export type Revision = {
  kind: RevisionKind;
  key: string;
  field: RevisionField;
  value: unknown;
  savedAt: Date;
  savedBy: string;
};

export type RevisionSummary = Omit<Revision, 'value'> & { id: string };

const COLLECTION = 'revisions';
const MAX_PER_ITEM = 30;
const LIST_LIMIT = 100;

async function revisions() {
  return (await getDb()).collection<Revision>(COLLECTION);
}

/** Keeps the value a save is about to replace; does nothing when the save changes nothing. */
export async function recordRevision(
  target: Pick<Revision, 'kind' | 'key' | 'field'>,
  previous: unknown,
  next: unknown,
  email: string,
): Promise<void> {
  if (isDeepStrictEqual(previous, next)) return;
  const col = await revisions();
  await col.insertOne({ ...target, value: previous, savedAt: new Date(), savedBy: email });
  const stale = await col
    .find(target, { projection: { _id: 1 } })
    .sort({ savedAt: -1, _id: -1 })
    .skip(MAX_PER_ITEM)
    .toArray();
  if (stale.length) await col.deleteMany({ _id: { $in: stale.map((d) => d._id) } });
}

export async function listRevisions(): Promise<RevisionSummary[]> {
  const docs = await (await revisions())
    .find({}, { projection: { value: 0 } })
    .sort({ savedAt: -1, _id: -1 })
    .limit(LIST_LIMIT)
    .toArray();
  return docs.map(({ _id, ...rest }) => ({ ...rest, id: _id.toString() }));
}

export async function getRevision(id: string): Promise<Revision | null> {
  if (!ObjectId.isValid(id)) return null;
  return (await revisions()).findOne({ _id: new ObjectId(id) }, { projection: { _id: 0 } });
}
