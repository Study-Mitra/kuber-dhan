import * as cheerio from 'cheerio';
import { MAX_TOP_MENU_CHARS } from '@/lib/cms/menu-limits';

export type MenuItem = { label: string; href: string; children: MenuItem[] };
export type MenuKind = 'header' | 'footer';

const MENU_SELECTOR: Record<MenuKind, string> = { header: 'ul#menu-main-menu', footer: 'ul#menu-main-menu-1' };
const MAX_ITEMS = 10;
const MAX_LABEL = 40;
const MAX_HEADER_ITEMS = 8;
const ACTIVE_ITEM = ['current-menu-item', 'current_page_item'];
const ACTIVE_ANCESTOR = ['current-menu-ancestor', 'current-menu-parent'];

type Located = { sourceCodeLocation?: { startTag?: { startOffset: number; endOffset: number }; endTag?: { startOffset: number } } | null };

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function loadRegion(html: string) {
  return cheerio.load(html, { sourceCodeLocationInfo: true }, false);
}

function menuRoot(html: string, which: MenuKind) {
  const $ = loadRegion(html);
  const ul = $(MENU_SELECTOR[which]).first();
  const loc = (ul.get(0) as Located | undefined)?.sourceCodeLocation;
  if (!loc?.startTag || !loc.endTag || !html.slice(loc.startTag.startOffset).startsWith('<ul')) return null;
  return { $, ul, inner: { start: loc.startTag.endOffset, end: loc.endTag.startOffset } };
}

type Q = ReturnType<ReturnType<typeof loadRegion>>;
type El = Q[number];

function readItem($: cheerio.CheerioAPI, li: El, withChildren: boolean): MenuItem {
  const a = $(li).children('a').first();
  const sub = withChildren ? $(li).children('ul.sub-menu').first().children('li').toArray() : [];
  return { label: a.text().trim(), href: (a.attr('href') ?? '').trim(), children: sub.map((c) => readItem($, c, false)) };
}

export function parseMenu(regionHtml: string, which: MenuKind): MenuItem[] {
  const root = menuRoot(regionHtml, which);
  if (!root) return [];
  return (root.ul as Q).children('li').toArray().map((li) => readItem(root.$, li, which === 'header'));
}

function itemHtml({ label, href, children }: MenuItem, which: MenuKind): string {
  const text = which === 'header' ? `<span>${escapeHtml(label)}</span>` : escapeHtml(label);
  const sub = which === 'header' && children.length ? `<ul class="sub-menu">${children.map((c) => itemHtml(c, which)).join('')}</ul>` : '';
  const cls = `menu-item${sub ? ' menu-item-has-children' : ''}`;
  return `<li class="${cls}"><a href="${escapeHtml(href)}">${text}</a>${sub}</li>`;
}

export function buildMenuHtml(items: MenuItem[], which: MenuKind): string {
  return items.map((item) => itemHtml(item, which)).join('\n');
}

export function replaceMenu(regionHtml: string, which: MenuKind, items: MenuItem[]): string {
  const root = menuRoot(regionHtml, which);
  if (!root) throw new Error(`The ${which} menu was not found.`);
  return regionHtml.slice(0, root.inner.start) + buildMenuHtml(items, which) + regionHtml.slice(root.inner.end);
}

const HREF_OK = /^(#|\/(?!\/)\S*|https?:\/\/\S+|tel:\S+|mailto:\S+)$/;

/** Returns a plain-English problem, or null when the menu can be saved. */
export function validateMenu(items: MenuItem[], which: MenuKind): string | null {
  if (which === 'header' && items.length > MAX_HEADER_ITEMS) {
    return `The top menu can have at most ${MAX_HEADER_ITEMS} main links. Put extra links inside a dropdown (Add sub-item).`;
  }
  const letters = items.reduce((sum, i) => sum + i.label.trim().length, 0);
  if (which === 'header' && letters > MAX_TOP_MENU_CHARS) {
    return `The main menu text is too long to fit on one line (at most ${MAX_TOP_MENU_CHARS} letters across all main links; now ${letters}). Shorten a label or move a link into a dropdown.`;
  }
  if (items.length > MAX_ITEMS) return `A menu can have at most ${MAX_ITEMS} items.`;
  for (const [i, item] of items.entries()) {
    const problem = checkItem(item, `Item ${i + 1}`);
    if (problem) return problem;
    if (which === 'footer' && item.children.length) return `Item ${i + 1}: footer links cannot have sub-items.`;
    if (item.children.length > MAX_ITEMS) return `Item ${i + 1}: at most ${MAX_ITEMS} sub-items.`;
    for (const [j, child] of item.children.entries()) {
      const childProblem = checkItem(child, `Item ${i + 1}, sub-item ${j + 1}`);
      if (childProblem) return childProblem;
      if (child.children.length) return `Item ${i + 1}, sub-item ${j + 1}: sub-items cannot have their own sub-items.`;
    }
  }
  return null;
}

function checkItem({ label, href }: MenuItem, where: string): string | null {
  if (!label.trim() || label.trim().length > MAX_LABEL) return `${where}: label must be 1 to ${MAX_LABEL} characters.`;
  if (!HREF_OK.test(href.trim())) return `${where}: link must start with / or https://`;
  return null;
}

const normalizePath = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p) || '/';

function withClasses(tag: string, add: string[]): string {
  const m = tag.match(/\sclass="([^"]*)"/);
  const merged = [...new Set([...(m ? m[1].split(/\s+/).filter(Boolean) : []), ...add])].join(' ');
  if (m) return tag.replace(m[0], () => ` class="${merged}"`);
  return tag.replace(/^<\w+/, (name) => `${name} class="${merged}"`);
}

const withAriaCurrent = (tag: string) => (/\saria-current=/.test(tag) ? tag : tag.replace(/^<a\b/, '<a aria-current="page"'));

/** Highlights the menu entry for this page path (and its parent), whatever the entry's id or classes are. */
export function markActive(regionHtml: string, which: MenuKind, pagePath: string | null): string {
  if (!pagePath) return regionHtml;
  const root = menuRoot(regionHtml, which);
  if (!root) return regionHtml;
  const target = normalizePath(pagePath);
  const edits: { start: number; end: number; text: string }[] = [];
  const startTag = (el: El) => (el as unknown as Located).sourceCodeLocation?.startTag;

  const visit = (li: El, parent: El | null) => {
    const a = root.$(li).children('a').first();
    const href = (a.attr('href') ?? '').trim();
    if (href.startsWith('/') && normalizePath(href.split(/[?#]/)[0]) === target) {
      const marks: [El, string[]][] = [[li, ACTIVE_ITEM]];
      if (parent) marks.push([parent, ACTIVE_ANCESTOR]);
      for (const [el, classes] of marks) {
        const tag = startTag(el);
        if (tag) edits.push({ start: tag.startOffset, end: tag.endOffset, text: withClasses(regionHtml.slice(tag.startOffset, tag.endOffset), classes) });
      }
      const aTag = startTag(a.get(0) as El);
      if (aTag) edits.push({ start: aTag.startOffset, end: aTag.endOffset, text: withAriaCurrent(regionHtml.slice(aTag.startOffset, aTag.endOffset)) });
    }
    if (which === 'header' && !parent) {
      for (const child of root.$(li).children('ul.sub-menu').first().children('li').toArray()) visit(child, li);
    }
  };
  for (const li of (root.ul as Q).children('li').toArray()) visit(li, null);

  // Merge edits that hit the same tag, then splice from the end so earlier offsets stay valid.
  const byStart = new Map<number, { start: number; end: number; text: string }>();
  for (const e of edits) {
    const prev = byStart.get(e.start);
    byStart.set(e.start, prev ? { ...e, text: withClasses(prev.text, classesOf(e.text)) } : e);
  }
  let out = regionHtml;
  for (const e of [...byStart.values()].sort((x, y) => y.start - x.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

const classesOf = (tag: string) => tag.match(/\sclass="([^"]*)"/)?.[1].split(/\s+/).filter(Boolean) ?? [];
