// Usage: node scripts/scrape.mjs [--refresh] | node scripts/scrape.mjs --assets <path...>   (see README)
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const ORIGIN = 'https://awadhjankalyansociety.com';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW = path.join(ROOT, 'data/raw');
const PAGES_DIR = path.join(ROOT, 'data/pages');
const PUBLIC = path.join(ROOT, 'public');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// path on the live site -> slug used for data/raw and data/pages
const PAGES = [
  '/', '/about/', '/contact/', '/gallery/', '/news/', '/online-payment/', '/membership/',
  '/loan-plans/', '/deposit-schemes/', '/careers/', '/faq/', '/team/', '/kanyadaan-yojna/',
  '/scheme/', '/scheme/regular-loan/', '/scheme/emergency-loan/', '/scheme/saving-account/',
  '/scheme/mis/', '/scheme/rd/', '/scheme/fd/', '/scheme/loan-against-deposit/',
];
const NOT_FOUND_PROBE = '/this-does-not-exist-xyz/';

const slugOf = (p) => (p === '/' ? 'index' : p.replace(/^\/|\/$/g, '').replace(/\//g, '_'));
const ASSET_EXT = /\.(css|js|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|eot|otf|mp4|webm|json|pdf)$/i;
const ACTIVE_TOKEN = /^(current[-_].+|page_item|page-item-\d+|current_page_parent|current_page_ancestor)$/;

async function fetchText(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA } });
      return { status: res.status, body: await res.text() };
    } catch (e) {
      if (i >= tries) throw e;
    }
  }
}

async function fetchBinary(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA } });
      return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
    } catch (e) {
      if (i >= tries) throw e;
    }
  }
}

/** Make same-origin URLs root-relative, in plain and JSON-escaped (\/) form. */
function localize(text) {
  return text
    .replace(/(?:https?:)?\\\/\\\/(?:www\.)?awadhjankalyansociety\.com(?:\\\/)?/g, '\\/')
    .replace(/(?:https?:)?\/\/(?:www\.)?awadhjankalyansociety\.com\/?/g, '/');
}

/** Same-origin asset paths referenced anywhere in a document (absolute, escaped or root-relative). */
function findAssetPaths(text) {
  const found = new Set();
  const re = /(?:(?:https?:)?(?:\\?\/){2}(?:www\.)?awadhjankalyansociety\.com|(?<=["'(\s,]))((?:\\?\/)wp-(?:content|includes)(?:\\?\/)[^"'\s)<>,]*)/g;
  for (const m of text.matchAll(re)) {
    const clean = m[1].replace(/\\\//g, '/').replace(/&#0?38;|&amp;/g, '&').split(/[?#]/)[0];
    if (ASSET_EXT.test(clean)) found.add(decodeURI(clean));
  }
  return found;
}

/** url(...) and @import targets inside a stylesheet, resolved against the sheet's own path. */
function findCssRefs(css, sheetPath) {
  const out = new Set();
  const re = /url\(\s*['"]?([^'")]+)['"]?\s*\)|@import\s+['"]([^'"]+)['"]/g;
  for (const m of css.matchAll(re)) {
    const ref = (m[1] || m[2]).trim();
    if (/^(data:|#|about:)/.test(ref)) continue;
    const abs = new URL(ref, ORIGIN + sheetPath);
    if (abs.host !== new URL(ORIGIN).host) continue;
    const p = decodeURI(abs.pathname);
    if (ASSET_EXT.test(p)) out.add(p);
  }
  return out;
}

const downloaded = new Set();
const failed = [];

async function downloadAssets(initial) {
  const queue = [...initial].filter((p) => !downloaded.has(p));
  const workers = Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const p = queue.shift();
      if (downloaded.has(p)) continue;
      downloaded.add(p);
      const dest = path.join(PUBLIC, p);
      let buf;
      if (fs.existsSync(dest)) {
        buf = fs.readFileSync(dest);
      } else {
        const { status, body } = await fetchBinary(ORIGIN + encodeURI(p));
        if (status !== 200) {
          failed.push(`${status} ${p}`);
          continue;
        }
        buf = /\.(css|js|json|svg)$/i.test(p) ? Buffer.from(localize(body.toString('utf8'))) : body;
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
      }
      if (/\.css$/i.test(p)) {
        for (const ref of findCssRefs(buf.toString('utf8'), p)) if (!downloaded.has(ref)) queue.push(ref);
      }
    }
  });
  await Promise.all(workers);
}

function attrsOf(el) {
  return { ...el.attribs };
}

/** Strip active-menu state from every menu <li> in a region; return the patches to restore it. */
function splitActiveState($, root) {
  const patches = [];
  root.find('li[class*="menu-item"]').each((_, li) => {
    const cls = li.attribs.class;
    const tokens = cls.split(' ');
    const base = tokens.filter((t) => !ACTIVE_TOKEN.test(t)).join(' ');
    const a = $(li).children('a').first();
    const aria = a.attr('aria-current');
    if (base === cls && !aria) return;
    patches.push({ base, active: cls, href: a.attr('href'), aria: aria ?? null });
    li.attribs.class = base;
    if (aria) a.removeAttr('aria-current');
  });
  return patches;
}

/** Same transform the Header/Footer components run at render time (lib/content.ts). */
function applyActive(html, patches) {
  let out = html;
  for (const p of patches) {
    const from = `class="${p.base}"><a href="${p.href}"`;
    const to = `class="${p.active}"><a href="${p.href}"${p.aria ? ` aria-current="${p.aria}"` : ''}`;
    out = out.split(from).join(to);
  }
  return out;
}

async function loadRaw(livePath, refresh) {
  const file = path.join(RAW, `${livePath === NOT_FOUND_PROBE ? '404' : slugOf(livePath)}.html`);
  if (!refresh && fs.existsSync(file) && fs.statSync(file).size > 50_000) return fs.readFileSync(file, 'utf8');
  const { status, body } = await fetchText(ORIGIN + livePath);
  if (status !== 200 && livePath !== NOT_FOUND_PROBE) throw new Error(`${status} ${livePath}`);
  fs.writeFileSync(file, body);
  return body;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--assets') {
    await downloadAssets(args.slice(1));
    console.log(`assets: ${downloaded.size} checked, ${failed.length} failed`, failed);
    return;
  }
  const refresh = args.includes('--refresh');
  fs.mkdirSync(RAW, { recursive: true });
  fs.mkdirSync(PAGES_DIR, { recursive: true });

  const docs = [];
  for (const p of [...PAGES, NOT_FOUND_PROBE]) {
    const raw = await loadRaw(p, refresh);
    docs.push({ livePath: p, slug: p === NOT_FOUND_PROBE ? '404' : slugOf(p), raw });
    console.log('page', p);
  }

  const assets = new Set();
  for (const d of docs) for (const a of findAssetPaths(d.raw)) assets.add(a);
  await downloadAssets(assets);

  let chrome = null;
  for (const d of docs) {
    const $ = cheerio.load(localize(d.raw));
    const head = $('head').children().toArray().map((el) => ({
      tag: el.tagName,
      attrs: attrsOf(el),
      html: ['style', 'script', 'title', 'noscript'].includes(el.tagName) ? $(el).html() : null,
    }));

    const page = $('#page');
    const header = page.children('header').first();
    const footer = page.children('footer').first();
    const originalHeader = $.html(header);
    const originalFooter = $.html(footer);
    const headerActive = splitActiveState($, header);
    const footerActive = splitActiveState($, footer);
    const shared = { header: $.html(header), footer: $.html(footer) };
    if (!chrome) chrome = shared;
    // A page whose chrome differs beyond active-menu state (e.g. WP's fetchpriority on the 404 logo) keeps its own copy.
    const headerOverride = shared.header === chrome.header ? null : originalHeader;
    const footerOverride = shared.footer === chrome.footer ? null : originalFooter;
    if (headerOverride || footerOverride) console.log(`  ${d.livePath}: own ${headerOverride ? 'header ' : ''}${footerOverride ? 'footer' : ''}`);
    if (
      (!headerOverride && applyActive(chrome.header, headerActive) !== originalHeader) ||
      (!footerOverride && applyActive(chrome.footer, footerActive) !== originalFooter)
    ) {
      throw new Error(`${d.livePath}: active-menu patches do not reproduce the live markup`);
    }

    const main = header.nextUntil(footer).toArray().map((el) => $.html(el)).join('\n');
    const afterFooter = footer.nextAll().toArray().map((el) => $.html(el)).join('\n');
    const tail = page.nextAll().toArray().map((el) => $.html(el)).join('\n');
    if (page.prevAll().length) throw new Error(`${d.livePath}: unexpected content before #page`);

    const data = {
      path: d.livePath === NOT_FOUND_PROBE ? null : d.livePath,
      htmlAttrs: attrsOf($('html')[0]),
      bodyAttrs: attrsOf($('body')[0]),
      pageAttrs: attrsOf(page[0]),
      head,
      headerActive,
      footerActive,
      headerOverride,
      footerOverride,
      main,
      afterFooter,
      tail,
    };
    fs.writeFileSync(path.join(PAGES_DIR, `${d.slug}.json`), JSON.stringify(data));
  }
  fs.writeFileSync(path.join(ROOT, 'data/chrome.json'), JSON.stringify(chrome));

  console.log(`pages: ${docs.length}, assets: ${downloaded.size} checked, ${failed.length} failed`);
  if (failed.length) console.log(failed.join('\n'));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
