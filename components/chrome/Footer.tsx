import RawHtml from '@/components/RawHtml';
import { annotate } from '@/lib/cms/annotate';
import { applyActive, type Chrome, type PageData } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

export default async function Footer({ page, chrome }: { page: PageData; chrome: Chrome }) {
  const render = await getRenderer();
  const html = !chrome.edited.footer && page.footerOverride ? page.footerOverride : applyActive(chrome.footer, page.footerActive);
  return <RawHtml html={render.html(annotate(html, 'footer'))} />;
}
