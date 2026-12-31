import { redirect } from 'next/navigation';
import { getSession } from '@/lib/admin/auth';
import { parseMenu } from '@/lib/cms/menu';
import { getChrome } from '@/lib/content';
import AdminShell from '@/components/admin/AdminShell';
import MenuEditor from '@/components/admin/MenuEditor';

export const metadata = { title: 'Menu — Site Admin', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

export default async function MenuPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login?next=%2Fadmin%2Fmenu');

  const chrome = await getChrome();

  return (
    <AdminShell
      email={session.email}
      section="menu"
      title="Menu"
      subtitle="The links at the top of every page and in the footer. Changes show on every page at once and are kept in History."
    >
      <MenuEditor which="header" initial={parseMenu(chrome.header, 'header')} saveLabel="Save header menu" />
      <MenuEditor which="footer" initial={parseMenu(chrome.footer, 'footer')} saveLabel="Save footer links" />
    </AdminShell>
  );
}
