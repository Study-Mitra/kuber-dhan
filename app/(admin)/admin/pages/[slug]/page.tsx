import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { effectivePath, getPage, seoOf } from '@/lib/content';
import AdminShell from '@/components/admin/AdminShell';
import { getRouteBySlug } from '@/lib/cms/routes';
import PageEditor from '@/components/admin/PageEditor';

export const metadata = { title: 'Edit page — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) redirect(`/admin/login?next=${encodeURIComponent(`/admin/pages/${slug}`)}`);

  const page = await getPage(slug);
  if (!page?.path) notFound();
  const path = (await effectivePath(slug))!;
  const hidden = Boolean((await getRouteBySlug(slug))?.hidden);

  return (
    <AdminShell
      email={session.email}
      title={`Edit ${path}`}
      subtitle="Hover to see what can be edited. Click it, change it on the right, then Save."
      actions={
        hidden ? null : (
          <a className="a-btn" href={path} target="_blank" rel="noreferrer">
            Open page
          </a>
        )
      }
    >
      {hidden ? (
        <p className="a-msg">This page is hidden from visitors. Show it from the Pages list to preview and edit it.</p>
      ) : (
        <PageEditor slug={slug} path={path} seo={seoOf(page.head)} />
      )}
    </AdminShell>
  );
}
