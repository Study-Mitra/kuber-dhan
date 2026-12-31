import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import AdminShell from '@/components/admin/AdminShell';
import AccountForm from '@/components/admin/AccountForm';

export const metadata = { title: 'Your account — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Faccount');

  return (
    <AdminShell
      email={session.email}
      section="account"
      title="Your account"
      subtitle={`Signed in as ${session.email}. Change your password here.`}
    >
      <AccountForm />
    </AdminShell>
  );
}
