import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { listRoutes } from '@/lib/cms/routes';
import { listPageOverrides } from '@/lib/cms/store';
import { getBasePage, listSlugs } from '@/lib/content';
import { PAGE_NAMES } from '@/lib/admin/page-names';
import AdminShell from '@/components/admin/AdminShell';
import PageRouteControls from '@/components/admin/PageRouteControls';

export const metadata = { title: 'Pages — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

const ORDER = Object.keys(PAGE_NAMES);

type Row = { slug: string; path: string; original: string; hidden: boolean; name: string; edited: string | null };

function PageTable({ rows }: { rows: Row[] }) {
  return (
    <div className="a-card a-table-wrap">
      <table className="a-table">
        <thead>
          <tr>
            <th>Page</th>
            <th>Address</th>
            <th>Last change</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug}>
              <td>
                <strong>{r.name}</strong>{' '}
                {r.hidden ? <span className="a-badge">Hidden</span> : null}
              </td>
              <td>
                {r.path}
                {r.path !== r.original ? <div className="a-panel-note">Original: {r.original}</div> : null}
              </td>
              <td>{r.edited ?? <span className="a-badge">Not changed yet</span>}</td>
              <td style={{ textAlign: 'right' }}>
                <PageRouteControls slug={r.slug} path={r.path} original={r.original} hidden={r.hidden} isHome={r.slug === 'index'} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function PagesList() {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Fpages');

  const edits = new Map((await listPageOverrides()).map((o) => [o.slug, o]));
  const routes = new Map((await listRoutes()).map((r) => [r.slug, r]));
  const rows: Row[] = listSlugs()
    .map((slug) => {
      const original = getBasePage(slug)!.path!;
      const edit = edits.get(slug);
      const route = routes.get(slug);
      return {
        slug,
        path: route?.path ?? original,
        original,
        hidden: Boolean(route?.hidden),
        name: PAGE_NAMES[original] ?? original,
        edited: edit ? edit.updatedAt.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null,
      };
    })
    .sort((a, b) => (ORDER.indexOf(a.original) + 1 || 99) - (ORDER.indexOf(b.original) + 1 || 99));

  return (
    <AdminShell email={session.email} title="Your website" subtitle="Every page of the website. Click Edit to change its words, photos or links.">
      <div className="a-card a-card-pad" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>How to update your website</h2>
        <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>
          <li>
            Click <strong>Edit</strong> next to a page. The page opens on the left.
          </li>
          <li>
            Click any heading, text, button or photo on it. A box opens on the right.
          </li>
          <li>
            Type the new words or upload a new photo, then click <strong>Save</strong>. The website changes at once.
          </li>
        </ol>
        <p className="a-panel-note" style={{ marginBottom: 0 }}>
          The header (menu) and footer are the same on every page, so changing them once changes them everywhere. To change the
          phone number, email or address on all pages together, use <a href="/admin/settings">Site settings</a>.
        </p>
      </div>

      <h2>Main pages</h2>
      <PageTable rows={rows.filter((r) => !r.original.startsWith('/scheme/'))} />
    </AdminShell>
  );
}
