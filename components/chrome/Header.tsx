import RawHtml from '@/components/RawHtml';
import { annotate } from '@/lib/cms/annotate';
import { markActive } from '@/lib/cms/menu';
import { applyActive, type Chrome, type PageData } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

export default async function Header({ page, chrome }: { page: PageData; chrome: Chrome }) {
  const render = await getRenderer();
  const base = !chrome.edited.header && page.headerOverride ? page.headerOverride : applyActive(chrome.header, page.headerActive);
  const html = markActive(base, 'header', page.path);
  return <RawHtml html={render.html(annotate(html, 'header'))} />;
}
