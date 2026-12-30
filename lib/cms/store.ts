import { GridFSBucket, ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';

export type Seo = { title: string; description: string };

export type PageOverride = {
  slug: string;
  main?: string;
  seo?: Seo;
  updatedAt: Date;
  updatedBy: string;
};

export type ChromeOverride = {
  _id: 'chrome';
  header?: string;
  footer?: string;
  updatedAt: Date;
  updatedBy: string;
};

export type SettingsOverride = {
  _id: 'settings';
  updatedAt: Date;
  updatedBy: string;
} & Record<string, unknown>;

const PAGES = 'pageContent';
const CHROME = 'siteChrome';
const SETTINGS = 'siteSettings';
const MEDIA_BUCKET = 'media';

export async function getPageOverride(slug: string): Promise<PageOverride | null> {
  const db = await getDb();
  return db.collection<PageOverride>(PAGES).findOne({ slug }, { projection: { _id: 0 } });
}

export async function listPageOverrides(): Promise<Pick<PageOverride, 'slug' | 'updatedAt' | 'updatedBy'>[]> {
  const db = await getDb();
  return db
    .collection<PageOverride>(PAGES)
    .find({}, { projection: { _id: 0, slug: 1, updatedAt: 1, updatedBy: 1 } })
    .toArray();
}

export async function savePageFields(slug: string, fields: { main?: string; seo?: Seo }, email: string): Promise<void> {
  const db = await getDb();
  await db
    .collection<PageOverride>(PAGES)
    .updateOne({ slug }, { $set: { ...fields, slug, updatedAt: new Date(), updatedBy: email } }, { upsert: true });
}

export async function getChromeOverride(): Promise<ChromeOverride | null> {
  const db = await getDb();
  return db.collection<ChromeOverride>(CHROME).findOne({ _id: 'chrome' });
}

export async function saveChromeRegion(region: 'header' | 'footer', html: string, email: string): Promise<void> {
  const db = await getDb();
  await db
    .collection<ChromeOverride>(CHROME)
    .updateOne({ _id: 'chrome' }, { $set: { [region]: html, updatedAt: new Date(), updatedBy: email } }, { upsert: true });
}

export async function getSettingsOverride(): Promise<SettingsOverride | null> {
  const db = await getDb();
  return db.collection<SettingsOverride>(SETTINGS).findOne({ _id: 'settings' });
}

export async function saveSettings(values: Record<string, string>, email: string): Promise<void> {
  const db = await getDb();
  await db
    .collection<SettingsOverride>(SETTINGS)
    .updateOne({ _id: 'settings' }, { $set: { ...values, updatedAt: new Date(), updatedBy: email } }, { upsert: true });
}

async function bucket(): Promise<GridFSBucket> {
  return new GridFSBucket(await getDb(), { bucketName: MEDIA_BUCKET });
}

/** Store an uploaded file; returns the public URL it is served from (app/media/[file]/route.ts). */
export async function saveMedia(data: Buffer, filename: string, contentType: string, email: string): Promise<string> {
  const ext = filename.includes('.') ? filename.split('.').pop()!.toLowerCase() : 'bin';
  const upload = (await bucket()).openUploadStream(filename, { metadata: { contentType, uploadedBy: email } });
  await new Promise<void>((resolve, reject) => {
    upload.once('finish', () => resolve());
    upload.once('error', reject);
    upload.end(data);
  });
  return `/media/${upload.id.toString()}.${ext}`;
}

export async function readMedia(id: string): Promise<{ data: Buffer; contentType: string } | null> {
  if (!ObjectId.isValid(id)) return null;
  const b = await bucket();
  const _id = new ObjectId(id);
  const [file] = await b.find({ _id }).toArray();
  if (!file) return null;
  const chunks: Buffer[] = [];
  for await (const chunk of b.openDownloadStream(_id)) chunks.push(chunk as Buffer);
  return { data: Buffer.concat(chunks), contentType: String(file.metadata?.contentType ?? 'application/octet-stream') };
}
