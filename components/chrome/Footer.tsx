import RawHtml from '@/components/RawHtml';
import { annotate } from '@/lib/cms/annotate';
import { markActive } from '@/lib/cms/menu';
import { applyActive, type Chrome, type PageData } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

export default async function Footer({ page, chrome }: { page: PageData; chrome: Chrome }) {
  const render = await getRenderer();
  const base = !chrome.edited.footer && page.footerOverride ? page.footerOverride : applyActive(chrome.footer, page.footerActive);
  const html = markActive(base, 'footer', page.path);
  return <RawHtml html={render.html(annotate(html, 'footer'))} />;
}
