import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Badge, ConfirmDialog, Empty, Modal, PageLoader } from '../../components/ui';

export default function Users() {
  const { profile } = useAuth();
  const [data, setData] = useState(null);
  const [q, setQ] = useState(''); const [role, setRole] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null); // {type,user,role?}
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    const p = new URLSearchParams({ page, ...(q && { q }), ...(role && { role }), ...(status && { status }) });
    api(`/admin/users?${p}`).then(setData).catch((e) => { toast.error(e.message); setData({ users: [], pages: 1 }); });
  }, [q, role, status, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const run = async () => {
    const { type, user, role: newRole } = confirm; setBusy(true);
    try {
      if (type === 'block') await api(`/admin/users/${user.id}/status`, { method: 'PATCH', body: { status: 'blocked' } });
      if (type === 'unblock') await api(`/admin/users/${user.id}/status`, { method: 'PATCH', body: { status: 'active' } });
      if (type === 'role') await api(`/admin/users/${user.id}/role`, { method: 'PATCH', body: { role: newRole } });
      if (type === 'delete') await api(`/admin/users/${user.id}`, { method: 'DELETE' });
      toast.success('Done'); setConfirm(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const view = async (u) => { try { setDetail((await api(`/admin/users/${u.id}`)).user); } catch (e) { toast.error(e.message); } };

  const text = confirm && {
    block: [`Block ${confirm.user.email}?`, 'They will be signed out and denied access until unblocked.', 'Block'],
    unblock: [`Unblock ${confirm.user.email}?`, 'They will regain access.', 'Unblock'],
    role: [`Change role to ${confirm.role}?`, `${confirm.user.email} will immediately get ${confirm.role} permissions.`, 'Change role'],
    delete: [`Delete ${confirm.user.email}?`, 'This permanently deletes the account, their classes and all collected usernames. This cannot be undone.', 'Delete permanently'],
  }[confirm.type];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Users</h1>
      <div className="card flex flex-wrap gap-3 p-4">
        <input className="input max-w-xs" placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">All roles</option><option value="admin">Admin</option><option value="cr">CR</option><option value="student">Student</option></select>
        <select className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="active">Active</option><option value="blocked">Blocked</option></select>
      </div>
      {!data ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          {data.users.length === 0 ? <Empty title="No users found" /> : (
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50"><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th><th className="th">Joined</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => {
                  const me = u.id === profile.id;
                  return (
                    <tr key={u.id}>
                      <td className="td font-medium">{u.name}{me && <span className="ml-2 text-xs text-slate-400">(you)</span>}</td>
                      <td className="td">{u.email}</td>
                      <td className="td"><select className="input w-auto py-1" disabled={me} value={u.role} onChange={(e) => e.target.value !== u.role && setConfirm({ type: 'role', user: u, role: e.target.value })}>
                        <option value="admin">admin</option><option value="cr">cr</option><option value="student">student</option></select></td>
                      <td className="td text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="td"><Badge value={u.status} /></td>
                      <td className="td whitespace-nowrap text-right">
                        <button className="mr-3 text-sm font-semibold text-indigo-600" onClick={() => view(u)}>View</button>
                        {!me && (u.status === 'active'
                          ? <button className="mr-3 text-sm font-semibold text-amber-600" onClick={() => setConfirm({ type: 'block', user: u })}>Block</button>
                          : <button className="mr-3 text-sm font-semibold text-emerald-600" onClick={() => setConfirm({ type: 'unblock', user: u })}>Unblock</button>)}
                        {!me && <button className="text-sm font-semibold text-rose-600" onClick={() => setConfirm({ type: 'delete', user: u })}>Delete</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 p-3 text-sm">
            <span className="text-slate-500">Page {data.page || 1} of {data.pages || 1}</span>
            <div className="flex gap-2"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button><button className="btn-ghost" disabled={page >= (data.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
          </div>
        </div>
      )}
      {confirm && <ConfirmDialog open danger={confirm.type !== 'unblock'} busy={busy} title={text[0]} message={text[1]} confirmLabel={text[2]} onConfirm={run} onClose={() => setConfirm(null)} />}
      <Modal open={!!detail} onClose={() => setDetail(null)} title="User details">
        {detail && <dl className="space-y-2 text-sm">
          {[['Name', detail.name], ['Email', detail.email], ['Role', detail.role], ['Status', detail.status], ['Registered', new Date(detail.createdAt).toLocaleString()], ['Classes created', detail.classCount]]
            .map(([k, v]) => <div key={k} className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
        </dl>}
      </Modal>
    </div>
  );
}
