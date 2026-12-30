import RawHtml from '@/components/RawHtml';
import { annotate } from '@/lib/cms/annotate';
import { applyActive, type Chrome, type PageData } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

export default async function Header({ page, chrome }: { page: PageData; chrome: Chrome }) {
  const render = await getRenderer();
  const html = !chrome.edited.header && page.headerOverride ? page.headerOverride : applyActive(chrome.header, page.headerActive);
  return <RawHtml html={render.html(annotate(html, 'header'))} />;
}
