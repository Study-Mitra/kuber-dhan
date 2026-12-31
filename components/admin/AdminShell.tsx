import type { ReactNode } from 'react';
import { logout } from '@/app/(admin)/admin/logout/actions';
import { countByStatus } from '@/lib/enquiries/store';
import { getSiteSettings } from '@/lib/site/settings';

export default async function AdminShell({
  email,
  section = 'pages',
  title,
  subtitle,
  actions,
  children,
}: {
  email: string;
  section?: 'pages' | 'menu' | 'settings' | 'enquiries' | 'history' | 'account' | 'users';
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const newEnquiries = (await countByStatus()).new;
  return (
    <div className="a-shell">
      <nav className="a-sidebar">
        <div className="a-brand">
          {(await getSiteSettings()).shortName} <span>Admin</span>
        </div>
        <a className={`a-nav-link${section === 'pages' ? ' active' : ''}`} href="/admin/pages">
          Pages
        </a>
        <a className={`a-nav-link${section === 'menu' ? ' active' : ''}`} href="/admin/menu">
          Menu
        </a>
        <a className={`a-nav-link${section === 'enquiries' ? ' active' : ''}`} href="/admin/enquiries">
          Enquiries
          {newEnquiries > 0 ? <span className="a-nav-count">{newEnquiries}</span> : null}
        </a>
        <a className={`a-nav-link${section === 'history' ? ' active' : ''}`} href="/admin/history">
          History
        </a>
        <a className={`a-nav-link${section === 'settings' ? ' active' : ''}`} href="/admin/settings">
          Site settings
        </a>
        <a className={`a-nav-link${section === 'users' ? ' active' : ''}`} href="/admin/users">
          Admin users
        </a>
        <a className={`a-nav-link${section === 'account' ? ' active' : ''}`} href="/admin/account">
          Your account
        </a>
        <a className="a-nav-link" href="/" target="_blank" rel="noreferrer">
          View site
        </a>
        <div className="a-sidebar-footer">
          <div style={{ marginBottom: 8 }}>{email}</div>
          <form action={logout}>
            <button className="a-btn" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </nav>

      <main className="a-main">
        <header className="a-header">
          <div>
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {actions ? <div>{actions}</div> : null}
        </header>
        {children}
      </main>
    </div>
  );
}
