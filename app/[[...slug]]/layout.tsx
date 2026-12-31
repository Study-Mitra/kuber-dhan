import type { ReactNode } from 'react';
import HeadNodes from '@/components/HeadNodes';
import RawHtml from '@/components/RawHtml';
import Header from '@/components/chrome/Header';
import Footer from '@/components/chrome/Footer';
import { effectivePath, getChrome, getPage, resolvePage, toProps, withPath, NOT_FOUND_SLUG, type PageData, type Resolved } from '@/lib/content';
import { withoutAnnouncement } from '@/lib/site/announcement';
import { getRenderer } from '@/lib/site/render';
import { getSiteSettings } from '@/lib/site/settings';

async function loadPage(resolved: Resolved): Promise<PageData> {
  if (resolved.kind === 'page') {
    const [page, path] = await Promise.all([getPage(resolved.slug), effectivePath(resolved.slug)]);
    if (page) return page.path && path && path !== page.path ? { ...page, path, head: withPath(page.head, page.path, path) } : { ...page, path };
  }
  return (await getPage(NOT_FOUND_SLUG))!;
}

// Root layout sits under the catch-all because <head>, body classes and the active menu differ per page; no globals.css on purpose.
export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const resolved = await resolvePage(slug);
  const [page, chrome, render, settings] = await Promise.all([
    loadPage(resolved),
    getChrome(),
    getRenderer(),
    getSiteSettings(),
  ]);

  return (
    <html {...toProps(page.htmlAttrs)} suppressHydrationWarning>
      <head>
        <HeadNodes nodes={page.head} render={render} />
        <script src="/kd/elementor-waypoint.js" />
        <script src="/kd/enquiry.js" defer />
        <link rel="stylesheet" href="/kd/site.css" />
      </head>
      <body {...toProps(page.bodyAttrs)} suppressHydrationWarning>
        <div {...toProps(page.pageAttrs)}>
          <Header page={page} chrome={chrome} />
          {children}
          <Footer page={page} chrome={chrome} />
          <RawHtml html={render.html(page.afterFooter)} />
        </div>
        <RawHtml html={render.html(settings.announcementOn === 'off' ? withoutAnnouncement(page.tail) : page.tail)} />
      </body>
    </html>
  );
}
