import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { listRevisions, type RevisionSummary } from '@/lib/cms/revisions';
import { getBasePage } from '@/lib/content';
import { PAGE_NAMES } from '@/lib/admin/page-names';
import AdminShell from '@/components/admin/AdminShell';
import RestoreButton from '@/components/admin/RestoreButton';

export const metadata = { title: 'History — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

function describe({ kind, key, field }: RevisionSummary): string {
  if (kind === 'chrome') return key === 'header' ? 'Header (all pages)' : 'Footer (all pages)';
  if (kind === 'settings') return 'Site settings';
  const path = getBasePage(key)?.path ?? key;
  return `Page: ${PAGE_NAMES[path] ?? path} — ${field === 'seo' ? 'Google title/description' : 'content'}`;
}

export default async function HistoryPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Fhistory');

  const revisions = await listRevisions();

  return (
    <AdminShell
      email={session.email}
      section="history"
      title="History"
      subtitle="Every change saved in the admin. Restore puts back the version from before that change."
    >
      {revisions.length === 0 ? (
        <div className="a-card">
          <div className="a-empty">No changes yet.</div>
        </div>
      ) : (
        <div className="a-card a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {revisions.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {r.savedAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td>{r.savedBy}</td>
                  <td>{describe(r)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <RestoreButton id={r.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
