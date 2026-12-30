import RawHtml from '@/components/RawHtml';
import { annotate } from '@/lib/cms/annotate';
import { getPage, NOT_FOUND_SLUG } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

export default async function NotFound() {
  const render = await getRenderer();
  return <RawHtml html={render.html(annotate((await getPage(NOT_FOUND_SLUG))!.main, 'main'))} />;
}
