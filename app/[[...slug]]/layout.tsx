import type { ReactNode } from 'react';
import HeadNodes from '@/components/HeadNodes';
import RawHtml from '@/components/RawHtml';
import Header from '@/components/chrome/Header';
import Footer from '@/components/chrome/Footer';
import { getChrome, getPage, slugFromSegments, toProps, NOT_FOUND_SLUG } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

// Root layout sits under the catch-all because <head>, body classes and the active menu differ per page; no globals.css on purpose.
export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const [page, chrome, render] = await Promise.all([
    getPage(slugFromSegments(slug)).then(async (p) => p ?? (await getPage(NOT_FOUND_SLUG))!),
    getChrome(),
    getRenderer(),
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
        <RawHtml html={render.html(page.tail)} />
      </body>
    </html>
  );
}
