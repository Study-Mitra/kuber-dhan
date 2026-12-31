import { notFound, permanentRedirect } from 'next/navigation';
import RawHtml from '@/components/RawHtml';
import { annotate } from '@/lib/cms/annotate';
import { getPage, listSlugs, resolvePage } from '@/lib/content';
import { getRenderer } from '@/lib/site/render';

export const dynamicParams = true;

export function generateStaticParams() {
  return listSlugs().map((slug) => ({ slug: slug === 'index' ? [] : slug.split('_') }));
}

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const resolved = await resolvePage(slug);
  if (resolved.kind === 'redirect') permanentRedirect(resolved.to);
  if (resolved.kind === 'notFound') notFound();
  const page = await getPage(resolved.slug);
  if (!page) notFound();
  const render = await getRenderer();
  return <RawHtml html={render.html(annotate(page.main, 'main'))} />;
}
