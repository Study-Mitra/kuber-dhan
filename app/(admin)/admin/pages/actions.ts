'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/admin/auth';
import { applyEdit, changeItem, readElement, versionOf, type EditableElement, type ElementEdit, type ItemChange, type Region } from '@/lib/cms/annotate';
import { savePageFields, saveChromeRegion, saveMedia, type Seo } from '@/lib/cms/store';
import { getChrome, getPage } from '@/lib/content';

export type LoadResult = { ok: true; element: EditableElement; region: Region; version: string } | { ok: false; error: string };
export type SaveResult = { ok: true } | { ok: false; error: string };
export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

const REGION_BY_PREFIX: Record<string, Region> = { m: 'main', h: 'header', f: 'footer' };
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

async function requireEmail(): Promise<string | null> {
  return (await getSession())?.email ?? null;
}

async function regionHtml(slug: string, region: Region): Promise<string | null> {
  if (region === 'main') return (await getPage(slug))?.main ?? null;
  return (await getChrome())[region];
}

function regionOf(id: string): Region | null {
  if (!/^[mhf]-\d+$/.test(id)) return null;
  return REGION_BY_PREFIX[id[0]];
}

export async function loadElement(slug: string, id: string): Promise<LoadResult> {
  if (!(await requireEmail())) return { ok: false, error: 'Your session expired. Sign in again.' };
  const region = regionOf(id);
  const html = region && (await regionHtml(slug, region));
  if (!region || html === null) return { ok: false, error: 'Page not found.' };
  const element = readElement(html, region, id);
  if (!element) return { ok: false, error: 'This element no longer exists. Reload the page.' };
  return { ok: true, element, region, version: versionOf(html) };
}

export async function saveElement(slug: string, id: string, version: string, edit: ElementEdit): Promise<SaveResult> {
  const email = await requireEmail();
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };
  const region = regionOf(id);
  const html = region && (await regionHtml(slug, region));
  if (!region || html === null) return { ok: false, error: 'Page not found.' };
  if (versionOf(html) !== version) return { ok: false, error: 'This part of the site was changed after you opened it. Reload and try again.' };

  const next = applyEdit(html, region, id, edit);
  if (next === null) return { ok: false, error: 'This element no longer exists. Reload the page.' };

  if (region === 'main') await savePageFields(slug, { main: next }, email);
  else await saveChromeRegion(region, next, email);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function changeListItem(slug: string, id: string, version: string, change: ItemChange): Promise<SaveResult> {
  const email = await requireEmail();
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };
  const region = regionOf(id);
  const html = region && (await regionHtml(slug, region));
  if (!region || html === null) return { ok: false, error: 'Page not found.' };
  if (versionOf(html) !== version) return { ok: false, error: 'This part of the site was changed after you opened it. Reload and try again.' };

  const next = changeItem(html, region, id, change);
  if (next === null) return { ok: false, error: 'This item can no longer be found. Reload the page.' };

  if (region === 'main') await savePageFields(slug, { main: next }, email);
  else await saveChromeRegion(region, next, email);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function saveSeo(slug: string, seo: Seo): Promise<SaveResult> {
  const email = await requireEmail();
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };
  if (!(await getPage(slug))) return { ok: false, error: 'Page not found.' };
  const title = seo.title.trim();
  if (!title) return { ok: false, error: 'Title cannot be empty.' };
  await savePageFields(slug, { seo: { title, description: seo.description.trim() } }, email);
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function uploadImage(formData: FormData): Promise<UploadResult> {
  const email = await requireEmail();
  if (!email) return { ok: false, error: 'Your session expired. Sign in again.' };
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'Choose an image first.' };
  if (!IMAGE_TYPES.has(file.type)) return { ok: false, error: 'Use a PNG, JPG, WEBP or GIF image.' };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'Image is larger than 5 MB.' };
  const url = await saveMedia(Buffer.from(await file.arrayBuffer()), file.name, file.type, email);
  return { ok: true, url };
}
