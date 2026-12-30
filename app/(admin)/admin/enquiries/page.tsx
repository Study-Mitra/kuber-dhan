import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { countByStatus, listEnquiries } from '@/lib/enquiries/store';
import { ENQUIRY_STATUSES, STATUS_LABELS, type EnquiryStatus } from '@/lib/enquiries/validate';
import AdminShell from '@/components/admin/AdminShell';
import EnquiryStatusControl from '@/components/admin/EnquiryStatus';

export const metadata = { title: 'Enquiries — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Fenquiries');

  const { status: requested } = await searchParams;
  const filter = ENQUIRY_STATUSES.find((s) => s === requested);
  const [enquiries, counts] = await Promise.all([listEnquiries(filter), countByStatus()]);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  const filters: { label: string; href: string; count: number; value?: EnquiryStatus }[] = [
    { label: 'All', href: '/admin/enquiries', count: total },
    ...ENQUIRY_STATUSES.map((s) => ({ label: STATUS_LABELS[s], href: `/admin/enquiries?status=${s}`, count: counts[s], value: s })),
  ];

  return (
    <AdminShell
      email={session.email}
      section="enquiries"
      title="Enquiries"
      subtitle="Messages sent from the website contact form. Mark each one Contacted or Closed once you have replied."
    >
      <div className="a-toolbar">
        {filters.map((f) => (
          <a key={f.label} className={`a-btn${f.value === filter ? ' a-btn-primary' : ''}`} href={f.href}>
            {f.label} ({f.count})
          </a>
        ))}
      </div>

      {enquiries.length === 0 ? (
        <div className="a-card">
          <div className="a-empty">No enquiries yet.</div>
        </div>
      ) : (
        <div className="a-card a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Name</th>
                <th>Message</th>
                <th>Page</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((e) => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {e.createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td>
                    <strong>{[e.firstName, e.lastName].filter(Boolean).join(' ')}</strong>
                    <div className="a-panel-note">
                      <a href={`mailto:${e.email}`}>{e.email}</a>
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'pre-wrap' }}>{e.message}</td>
                  <td>
                    <div className="a-panel-note">{e.page}</div>
                  </td>
                  <td>
                    <EnquiryStatusControl id={e.id} status={e.status} />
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
