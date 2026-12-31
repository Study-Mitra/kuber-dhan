import fs from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import * as cheerio from 'cheerio';
import { listRoutes } from '@/lib/cms/routes';
import { getChromeOverride, getPageOverride, type Seo } from '@/lib/cms/store';

export type HeadNode = { tag: string; attrs: Record<string, string>; html: string | null };
export type ActivePatch = { base: string; active: string; href: string; aria: string | null };

export type PageData = {
  path: string | null;
  htmlAttrs: Record<string, string>;
  bodyAttrs: Record<string, string>;
  pageAttrs: Record<string, string>;
  head: HeadNode[];
  headerActive: ActivePatch[];
  footerActive: ActivePatch[];
  headerOverride: string | null;
  footerOverride: string | null;
  main: string;
  afterFooter: string;
  tail: string;
};

export type Chrome = { header: string; footer: string; edited: { header: boolean; footer: boolean } };

const DATA = path.join(process.cwd(), 'data');

export const NOT_FOUND_SLUG = '404';

export function slugFromSegments(segments: string[] | undefined): string {
  return segments && segments.length ? segments.join('_') : 'index';
}

export type Resolved = { kind: 'page'; slug: string } | { kind: 'redirect'; to: string } | { kind: 'notFound' };

const NOT_FOUND: Resolved = { kind: 'notFound' };

const resolveJoined = cache(async (joined: string): Promise<Resolved> => {
  const segments = joined ? joined.split('/') : [];
  if (segments.some((s) => s.includes('_')) || segments[0] === 'index' || segments[0] === NOT_FOUND_SLUG) return NOT_FOUND;

  const routes = await listRoutes();
  const requested = segments.length ? `/${joined}/` : '/';
  const custom = routes.find((r) => r.path === requested);
  if (custom) return custom.hidden ? NOT_FOUND : { kind: 'page', slug: custom.slug };

  const slug = slugFromSegments(segments);
  if (!getBasePage(slug)) return NOT_FOUND;
  const route = routes.find((r) => r.slug === slug);
  if (route?.hidden) return NOT_FOUND;
  return route?.path ? { kind: 'redirect', to: route.path } : { kind: 'page', slug };
});

/** Decides which page an address shows. Shared by the page and the layout through React cache. */
export const resolvePage = (segments: string[] | undefined): Promise<Resolved> => resolveJoined((segments ?? []).join('/'));

/** The address visitors use for this page: its custom address, else the original. */
export async function effectivePath(slug: string): Promise<string | null> {
  const route = (await listRoutes()).find((r) => r.slug === slug);
  return route?.path ?? getBasePage(slug)?.path ?? null;
}

export function listSlugs(): string[] {
  return fs
    .readdirSync(path.join(DATA, 'pages'))
    .map((f) => f.replace(/\.json$/, ''))
    .filter((s) => s !== NOT_FOUND_SLUG);
}

/** The page as scraped from the live site (data/pages), before admin edits. */
export function getBasePage(slug: string): PageData | null {
  const file = path.join(DATA, 'pages', `${slug}.json`);
  if (!/^[\w-]+$/.test(slug) || !fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function getBaseChrome(): { header: string; footer: string } {
  return JSON.parse(fs.readFileSync(path.join(DATA, 'chrome.json'), 'utf8'));
}

const decode = (html: string) => cheerio.load(`<p>${html}</p>`, null, false)('p').text();

export function seoOf(head: HeadNode[]): Seo {
  const title = head.find((n) => n.tag === 'title')?.html ?? '';
  const description = head.find((n) => n.tag === 'meta' && n.attrs.name === 'description')?.attrs.content ?? '';
  return { title: decode(title), description };
}

const SEO_TITLE_META = new Set(['og:title', 'twitter:title']);
const SEO_DESCRIPTION_META = new Set(['description', 'og:description', 'twitter:description']);

function withSeo(head: HeadNode[], seo: Seo): HeadNode[] {
  return head.map((n) => {
    if (n.tag === 'title') return { ...n, html: seo.title };
    if (n.tag !== 'meta') return n;
    const key = n.attrs.property ?? n.attrs.name;
    if (SEO_TITLE_META.has(key)) return { ...n, attrs: { ...n.attrs, content: seo.title } };
    if (SEO_DESCRIPTION_META.has(key)) return { ...n, attrs: { ...n.attrs, content: seo.description } };
    return n;
  });
}

/** Points canonical, og:url and twitter:url at the page's current address. */
export function withPath(head: HeadNode[], from: string, to: string): HeadNode[] {
  const swap = (value: string) => {
    const origin = value.match(/^https?:\/\/[^/]+/)?.[0] ?? '';
    const rest = value.slice(origin.length);
    return rest.startsWith(from) ? origin + to + rest.slice(from.length) : value;
  };
  return head.map((n) => {
    const attr =
      n.tag === 'link' && n.attrs.rel === 'canonical'
        ? 'href'
        : n.tag === 'meta' && (n.attrs.property === 'og:url' || n.attrs.name === 'twitter:url' || n.attrs.property === 'twitter:url')
          ? 'content'
          : null;
    return attr && n.attrs[attr] ? { ...n, attrs: { ...n.attrs, [attr]: swap(n.attrs[attr]) } } : n;
  });
}

/** Base page with the admin's saved edits applied. Titles come back as plain text. */
export async function getPage(slug: string): Promise<PageData | null> {
  const base = getBasePage(slug);
  if (!base) return null;
  const override = await getPageOverride(slug);
  const head = override?.seo
    ? withSeo(base.head, override.seo)
    : base.head.map((n) => (n.tag === 'title' ? { ...n, html: seoOf(base.head).title } : n));
  return { ...base, main: override?.main ?? base.main, head };
}

export async function getChrome(): Promise<Chrome> {
  const base = getBaseChrome();
  const override = await getChromeOverride();
  return {
    header: override?.header ?? base.header,
    footer: override?.footer ?? base.footer,
    edited: { header: Boolean(override?.header), footer: Boolean(override?.footer) },
  };
}

/** Re-apply the active-menu classes for this page. */
export function applyActive(html: string, patches: ActivePatch[]): string {
  let out = html;
  for (const p of patches) {
    const from = `class="${p.base}"><a href="${p.href}"`;
    const to = `class="${p.active}"><a href="${p.href}"${p.aria ? ` aria-current="${p.aria}"` : ''}`;
    out = out.split(from).join(to);
  }
  return out;
}

const ATTR_TO_PROP: Record<string, string> = {
  class: 'className',
  charset: 'charSet',
  'http-equiv': 'httpEquiv',
  crossorigin: 'crossOrigin',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  referrerpolicy: 'referrerPolicy',
  fetchpriority: 'fetchPriority',
};

/** HTML attribute map -> React props. */
export function toProps(attrs: Record<string, string>): Record<string, string> {
  const props: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) props[ATTR_TO_PROP[k] ?? k] = v;
  return props;
}
