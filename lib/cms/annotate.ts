import { createHash } from 'node:crypto';
import * as cheerio from 'cheerio';
import type { AnyNode, Element } from 'domhandler';

export type Region = 'main' | 'header' | 'footer';

export const REGION_PREFIX: Record<Region, string> = { main: 'm', header: 'h', footer: 'f' };

export type EditableElement = {
  id: string;
  tag: string;
  html: string;
  hasMarkup: boolean;
  href: string | null;
  target: string | null;
  src: string | null;
  alt: string | null;
  inList: boolean;
};

export type ItemChange = 'duplicate' | 'remove';

export type ElementEdit = {
  html?: string;
  text?: string;
  href?: string;
  newTab?: boolean;
  src?: string;
  alt?: string;
};

const ALWAYS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'button', 'img', 'li', 'td', 'th', 'label', 'blockquote', 'figcaption']);
// Wrappers only count when they hold text themselves; otherwise every layout <div> would be clickable.
const IF_OWN_TEXT = new Set(['div', 'span', 'rs-layer', 'strong', 'em', 'b', 'small']);
const ID_ATTR = 'data-kd-id';

const load = (html: string) => cheerio.load(html, null, false);

function hasOwnText(el: Element): boolean {
  return el.children.some((c: AnyNode) => c.type === 'text' && c.data.trim() !== '');
}

function editables($: cheerio.CheerioAPI): Element[] {
  return $('*')
    .toArray()
    .filter((el): el is Element => el.type === 'tag' && (ALWAYS.has(el.tagName) || (IF_OWN_TEXT.has(el.tagName) && hasOwnText(el))));
}

/** Content hash of a region; a save is rejected when the region changed after the editor read it. */
export function versionOf(html: string): string {
  return createHash('sha1').update(html).digest('hex').slice(0, 16);
}

/** Number every editable element in document order: data-kd-id="m-12". */
export function annotate(html: string, region: Region): string {
  const $ = load(html);
  editables($).forEach((el, i) => {
    el.attribs[ID_ATTR] = `${REGION_PREFIX[region]}-${i}`;
  });
  return $.html();
}

function find($: cheerio.CheerioAPI, region: Region, id: string): Element | null {
  const [prefix, n] = id.split('-');
  if (prefix !== REGION_PREFIX[region]) return null;
  return editables($)[Number(n)] ?? null;
}

// Text-level tags never count as a list item, so clicking a heading inside a card picks the whole card.
const NOT_ITEM = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'strong', 'em', 'b', 'i', 'small', 'br', 'a', 'img']);
// Classes added by scripts or for state; ignored when comparing siblings.
const STATE_CLASS = /^(active|current.*|show|open|animated|wow|slick-.*|swiper-slide-(active|next|prev|duplicate)|elementor-repeater-item-.*|elementor-element-.*)$/;

const signature = (el: Element) =>
  `${el.tagName}.${(el.attribs.class ?? '').split(/\s+/).filter((c) => c && !STATE_CLASS.test(c)).sort().join('.')}`;

/** The nearest ancestor that is one of several look-alike siblings: an FAQ entry, a card, a gallery photo, a slide. */
function listItem(el: Element): Element | null {
  for (let node: Element = el, depth = 0; depth < 10 && node.parent?.type === 'tag'; node = node.parent as Element, depth++) {
    if (NOT_ITEM.has(node.tagName)) continue;
    const sig = signature(node);
    const twins = (node.parent as Element).children.filter((c): c is Element => c.type === 'tag' && signature(c) === sig);
    if (twins.length >= 2) return node;
  }
  return null;
}

export function readElement(html: string, region: Region, id: string): EditableElement | null {
  const $ = load(html);
  const el = find($, region, id);
  if (!el) return null;
  const inner = $(el).html() ?? '';
  return {
    id,
    tag: el.tagName,
    html: inner,
    hasMarkup: /<[a-z!]/i.test(inner),
    href: el.attribs.href ?? null,
    target: el.attribs.target ?? null,
    src: el.tagName === 'img' ? (el.attribs['data-lazyload'] ?? el.attribs['data-src'] ?? el.attribs.src ?? null) : null,
    alt: el.attribs.alt ?? null,
    inList: listItem(el) !== null,
  };
}

/** Copy the clicked element's list item (placed right after it) or remove it. */
export function changeItem(html: string, region: Region, id: string, change: ItemChange): string | null {
  const $ = load(html);
  const el = find($, region, id);
  const item = el && listItem(el);
  if (!item) return null;
  if (change === 'remove') {
    $(item).remove();
    return $.html();
  }
  const copy = $(item).clone();
  const suffix = `-c${Date.now().toString(36)}`;
  // Ids must stay unique, or FAQ toggles and tabs in the copy would open the original.
  copy.find('[id]').addBack('[id]').each((_, node) => {
    const old = $(node).attr('id')!;
    const next = old + suffix;
    $(node).attr('id', next);
    copy.find(`[href="#${old}"], [data-target="#${old}"], [data-bs-target="#${old}"]`).each((__, ref) => {
      for (const attr of ['href', 'data-target', 'data-bs-target']) if ($(ref).attr(attr) === `#${old}`) $(ref).attr(attr, `#${next}`);
    });
    copy.find(`[aria-controls="${old}"]`).attr('aria-controls', next);
    copy.find(`[aria-labelledby="${old}"]`).attr('aria-labelledby', next);
    copy.find(`[for="${old}"]`).attr('for', next);
  });
  $(item).after(copy);
  return $.html();
}

/** Apply one edit to the stored (un-annotated) region HTML and return the new region HTML. */
export function applyEdit(html: string, region: Region, id: string, edit: ElementEdit): string | null {
  const $ = load(html);
  const el = find($, region, id);
  if (!el) return null;
  const node = $(el);

  if (edit.text !== undefined) node.text(edit.text);
  else if (edit.html !== undefined) node.html(edit.html);

  if (edit.href !== undefined) node.attr('href', edit.href);
  if (edit.newTab !== undefined) {
    if (edit.newTab) node.attr('target', '_blank');
    else node.removeAttr('target');
  }

  if (el.tagName === 'img') {
    if (edit.src) {
      // A lightbox link to the old file must open the new one.
      const oldSrcs = [node.attr('data-lazyload'), node.attr('data-src'), node.attr('src')];
      const link = node.parent('a');
      if (link.length && oldSrcs.includes(link.attr('href'))) link.attr('href', edit.src);
      node.attr('src', edit.src);
      // Lazy-load and responsive attributes would otherwise keep showing the old file.
      for (const attr of ['data-lazyload', 'data-src']) if (node.attr(attr) !== undefined) node.attr(attr, edit.src);
      node.removeAttr('srcset').removeAttr('sizes').removeAttr('data-srcset');
      // The old file's dimensions would stretch a new image of a different shape.
      node.removeAttr('width').removeAttr('height');
    }
    if (edit.alt !== undefined) node.attr('alt', edit.alt);
  }
  return $.html();
}
