import type { Collection } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { parseMenu, replaceMenu, type MenuItem, type MenuKind } from '@/lib/cms/menu';
import { regionHtml, saveRegionHtml } from '@/lib/cms/save';
import { getBasePage, listSlugs, NOT_FOUND_SLUG } from '@/lib/content';

export type PageRoute = {
  slug: string;
  path?: string;
  hidden?: boolean;
  updatedAt: Date;
  updatedBy: string;
};

export type RouteResult = { ok: true } | { ok: false; error: string };

const ROUTES = 'pageRoutes';
const HOME_SLUG = 'index';
const MAX_PATH = 80;
const PATH_RE = /^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*\/$/;
const RESERVED_FIRST = new Set(['admin', 'api', 'media', 'brand', 'theme-css', 'wp-content', 'wp-includes', 'kd', '_next', 'index', '404']);

export async function listRoutes(): Promise<PageRoute[]> {
  const db = await getDb();
  return db.collection<PageRoute>(ROUTES).find({}, { projection: { _id: 0 } }).toArray();
}

export async function getRouteBySlug(slug: string): Promise<PageRoute | null> {
  const db = await getDb();
  return db.collection<PageRoute>(ROUTES).findOne({ slug }, { projection: { _id: 0 } });
}

export async function getRouteByPath(path: string): Promise<PageRoute | null> {
  const db = await getDb();
  return db.collection<PageRoute>(ROUTES).findOne({ path }, { projection: { _id: 0 } });
}

let pathIndex: Promise<unknown> | null = null;

function ensurePathIndex(col: Collection<PageRoute>) {
  pathIndex ??= col.createIndex({ path: 1 }, { unique: true, partialFilterExpression: { path: { $type: 'string' } } }).catch((err) => {
    pathIndex = null;
    throw err;
  });
  return pathIndex;
}

async function writeRoute(slug: string, fields: { path?: string | null; hidden?: boolean }, email: string): Promise<void> {
  const db = await getDb();
  const col = db.collection<PageRoute>(ROUTES);
  await ensurePathIndex(col);
  const set: Partial<PageRoute> = { slug, updatedAt: new Date(), updatedBy: email };
  const unset: Record<string, ''> = {};
  if (fields.path === null) unset.path = '';
  else if (fields.path !== undefined) set.path = fields.path;
  if (fields.hidden === false) unset.hidden = '';
  else if (fields.hidden) set.hidden = true;
  await col.updateOne({ slug }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) }, { upsert: true });
  await col.deleteOne({ slug, path: { $exists: false }, hidden: { $exists: false } });
}

function isEditable(slug: string): boolean {
  return slug !== HOME_SLUG && slug !== NOT_FOUND_SLUG && getBasePage(slug) !== null;
}

function tidy(input: string): string {
  let p = input.trim().toLowerCase();
  if (!p.startsWith('/')) p = `/${p}`;
  if (!p.endsWith('/')) p = `${p}/`;
  return p;
}

/** Returns the cleaned address, or a plain-English problem. */
async function validatePath(slug: string, input: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  if (!input.trim()) return { ok: false, error: 'Type the new address.' };
  const path = tidy(input);
  if (path.length > MAX_PATH) return { ok: false, error: `The address can be at most ${MAX_PATH} characters.` };
  if (!PATH_RE.test(path)) {
    return { ok: false, error: 'Use only letters, numbers and single dashes, for example /join-us/. Parts are separated by /.' };
  }
  if (RESERVED_FIRST.has(path.split('/')[1])) return { ok: false, error: 'This address is used by the system. Choose a different one.' };
  for (const other of listSlugs()) {
    if (other !== slug && getBasePage(other)?.path === path) return { ok: false, error: 'Another page already uses this address.' };
  }
  const taken = await getRouteByPath(path);
  if (taken && taken.slug !== slug) return { ok: false, error: 'Another page already uses this address.' };
  return { ok: true, path };
}

const sameHref = (a: string, b: string) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');

function retarget(items: MenuItem[], from: string, to: string): { items: MenuItem[]; changed: boolean } {
  let changed = false;
  const walk = (list: MenuItem[]): MenuItem[] =>
    list.map((item) => {
      const hit = sameHref(item.href, from);
      if (hit) changed = true;
      return { ...item, href: hit ? to : item.href, children: walk(item.children) };
    });
  return { items: walk(items), changed };
}

async function syncMenus(slug: string, from: string, to: string, email: string): Promise<void> {
  for (const which of ['header', 'footer'] as MenuKind[]) {
    const html = await regionHtml(slug, which);
    if (!html) continue;
    const { items, changed } = retarget(parseMenu(html, which), from, to);
    if (changed) await saveRegionHtml(slug, which, replaceMenu(html, which, items), email);
  }
}

/** Pass null to go back to the page's original address. Menu links to the old address are moved too. */
export async function setPagePath(slug: string, input: string | null, email: string): Promise<RouteResult> {
  if (!isEditable(slug)) return { ok: false, error: 'This page cannot have its address changed.' };
  const original = getBasePage(slug)!.path!;
  let next: string | null = null;
  if (input !== null) {
    const checked = await validatePath(slug, input);
    if (!checked.ok) return checked;
    next = checked.path === original ? null : checked.path;
  }
  const previous = (await getRouteBySlug(slug))?.path ?? original;
  try {
    await writeRoute(slug, { path: next }, email);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { ok: false, error: 'Another page already uses this address.' };
    throw err;
  }
  const target = next ?? original;
  if (target !== previous) await syncMenus(slug, previous, target, email);
  return { ok: true };
}

export async function setPageHidden(slug: string, hidden: boolean, email: string): Promise<RouteResult> {
  if (!isEditable(slug)) return { ok: false, error: 'This page cannot be hidden.' };
  await writeRoute(slug, { hidden }, email);
  return { ok: true };
}
