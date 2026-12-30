import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { listPageOverrides } from '@/lib/cms/store';
import { getBasePage, listSlugs } from '@/lib/content';
import AdminShell from '@/components/admin/AdminShell';

export const metadata = { title: 'Pages — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

const PAGE_NAMES: Record<string, string> = {
  '/': 'Home',
  '/about/': 'About us',
  '/membership/': 'Membership',
  '/deposit-schemes/': 'Deposit schemes',
  '/loan-plans/': 'Loan plans',
  '/kanyadaan-yojna/': 'Kanyadaan Yojna',
  '/gallery/': 'Gallery',
  '/news/': 'News & events',
  '/online-payment/': 'Online payment',
  '/contact/': 'Contact us',
  '/careers/': 'Careers',
  '/faq/': 'FAQ',
  '/team/': 'Team',
  '/scheme/': 'All schemes',
  '/scheme/saving-account/': 'Saving account',
  '/scheme/fd/': 'Fixed deposit (FD)',
  '/scheme/rd/': 'Recurring deposit (RD)',
  '/scheme/mis/': 'Monthly income scheme (MIS)',
  '/scheme/regular-loan/': 'Regular loan',
  '/scheme/emergency-loan/': 'Emergency loan',
  '/scheme/loan-against-deposit/': 'Loan against deposit',
};

const ORDER = Object.keys(PAGE_NAMES);

type Row = { slug: string; path: string; name: string; edited: string | null };

function PageTable({ rows }: { rows: Row[] }) {
  return (
    <div className="a-card a-table-wrap">
      <table className="a-table">
        <thead>
          <tr>
            <th>Page</th>
            <th>Last change</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slug}>
              <td>
                <strong>{r.name}</strong>
                <div className="a-panel-note">{r.path}</div>
              </td>
              <td>{r.edited ?? <span className="a-badge">Not changed yet</span>}</td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                <a className="a-btn" href={r.path} target="_blank" rel="noreferrer">
                  View
                </a>{' '}
                <a className="a-btn a-btn-primary" href={`/admin/pages/${r.slug}`}>
                  Edit
                </a>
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
  const rows: Row[] = listSlugs()
    .map((slug) => {
      const path = getBasePage(slug)!.path!;
      const edit = edits.get(slug);
      return {
        slug,
        path,
        name: PAGE_NAMES[path] ?? path,
        edited: edit ? edit.updatedAt.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null,
      };
    })
    .sort((a, b) => (ORDER.indexOf(a.path) + 1 || 99) - (ORDER.indexOf(b.path) + 1 || 99));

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
      <PageTable rows={rows.filter((r) => !r.path.startsWith('/scheme/'))} />

      <h2 style={{ marginTop: 24 }}>Schemes</h2>
      <PageTable rows={rows.filter((r) => r.path.startsWith('/scheme/'))} />
    </AdminShell>
  );
}
