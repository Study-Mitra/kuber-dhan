import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { getPage, seoOf } from '@/lib/content';
import AdminShell from '@/components/admin/AdminShell';
import PageEditor from '@/components/admin/PageEditor';

export const metadata = { title: 'Edit page — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) redirect(`/admin/login?next=${encodeURIComponent(`/admin/pages/${slug}`)}`);

  const page = await getPage(slug);
  if (!page?.path) notFound();

  return (
    <AdminShell
      email={session.email}
      title={`Edit ${page.path}`}
      subtitle="Hover to see what can be edited. Click it, change it on the right, then Save."
      actions={
        <a className="a-btn" href={page.path} target="_blank" rel="noreferrer">
          Open page
        </a>
      }
    >
      <PageEditor slug={slug} path={page.path} seo={seoOf(page.head)} />
    </AdminShell>
  );
}
