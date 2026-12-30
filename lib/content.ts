import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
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

/** Re-apply the live site's active-menu classes for this page (mirror of scripts/scrape.mjs). */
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
