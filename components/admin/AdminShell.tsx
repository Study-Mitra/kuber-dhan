import type { ReactNode } from 'react';
import { logout } from '@/app/(admin)/admin/logout/actions';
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
  section?: 'pages' | 'settings';
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="a-shell">
      <nav className="a-sidebar">
        <div className="a-brand">
          {(await getSiteSettings()).shortName} <span>Admin</span>
        </div>
        <a className={`a-nav-link${section === 'pages' ? ' active' : ''}`} href="/admin/pages">
          Pages
        </a>
        <a className={`a-nav-link${section === 'settings' ? ' active' : ''}`} href="/admin/settings">
          Site settings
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
