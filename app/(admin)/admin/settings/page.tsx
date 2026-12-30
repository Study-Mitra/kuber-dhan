import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { getSiteSettings } from '@/lib/site/settings';
import AdminShell from '@/components/admin/AdminShell';
import SettingsForm from '@/components/admin/SettingsForm';

export const metadata = { title: 'Site settings — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Fsettings');

  return (
    <AdminShell
      email={session.email}
      section="settings"
      title="Site settings"
      subtitle="Name, phone, email and address used everywhere on the site: header, footer, contact page, call and WhatsApp buttons, and the logo."
    >
      <SettingsForm initial={await getSiteSettings()} />
    </AdminShell>
  );
}
