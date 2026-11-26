import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../lib/appName';

/** Shared shell. The CR app and the Admin panel use it with different nav sets and branding (separate panels). */
export default function Layout({ nav, title, tone = 'indigo' }) {
  const { profile, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const bg = tone === 'slate' ? 'bg-slate-900' : 'bg-indigo-950';

  return (
    <div className="min-h-screen lg:flex">
      <aside className={`${bg} fixed inset-y-0 left-0 z-40 w-64 transform text-white transition lg:static lg:translate-x-0 ${open ? '' : '-translate-x-full'}`}>
        <div className="px-6 py-6">
          <p className="text-lg font-bold">{APP_NAME}</p>
          <p className="text-xs text-indigo-200">{title}</p>
        </div>
        <nav className="space-y-1 px-3">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-white/15' : 'text-indigo-100 hover:bg-white/10'}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        {profile?.role === 'admin' && (
          <div className="mt-6 px-3">
            <Link to={title.includes('Admin') ? '/cr' : '/admin'} className="block rounded-lg px-3 py-2 text-sm text-indigo-200 hover:bg-white/10">
              {title.includes('Admin') ? '← CR dashboard' : 'Admin panel →'}
            </Link>
          </div>
        )}
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Menu">☰</button>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{profile?.name}</p>
              <p className="text-xs capitalize text-slate-500">{profile?.role}</p>
            </div>
            <button className="btn-ghost" onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
