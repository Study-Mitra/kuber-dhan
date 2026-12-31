import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { listAdmins } from '@/lib/admin/users';
import AdminShell from '@/components/admin/AdminShell';
import UsersPanel from '@/components/admin/UsersPanel';

export const metadata = { title: 'Admin users — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Fusers');

  const rows = (await listAdmins()).map((a) => ({ email: a.email, createdAt: a.createdAt.toISOString() }));

  return (
    <AdminShell
      email={session.email}
      section="users"
      title="Admin users"
      subtitle="People who can sign in to this admin. Each new admin gets a generated password that you hand over once."
    >
      <UsersPanel rows={rows} self={session.email} />
    </AdminShell>
  );
}
