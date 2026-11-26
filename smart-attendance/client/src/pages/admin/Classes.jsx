import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { Badge, ConfirmDialog, Empty, Modal, PageLoader } from '../../components/ui';

export default function Classes() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState(''); const [platform, setPlatform] = useState(''); const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    const p = new URLSearchParams({ page, ...(q && { q }), ...(platform && { platform }) });
    api(`/admin/classes?${p}`).then(setData).catch((e) => { toast.error(e.message); setData({ classes: [], pages: 1 }); });
  }, [q, platform, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const view = async (c) => { try { setDetail(await api(`/admin/classes/${c._id}`)); } catch (e) { toast.error(e.message); } };
  const remove = async () => {
    setBusy(true);
    try { await api(`/admin/classes/${del._id}`, { method: 'DELETE' }); toast.success('Class removed'); setDel(null); load(); }
    catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Classes</h1>
      <div className="card flex flex-wrap gap-3 p-4">
        <input className="input max-w-xs" placeholder="Search name or course code" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input w-auto" value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1); }}><option value="">All platforms</option><option value="zoom">Zoom</option><option value="meet">Google Meet</option></select>
      </div>
      {!data ? <PageLoader /> : (
        <div className="card overflow-x-auto">
          {data.classes.length === 0 ? <Empty title="No classes found" /> : (
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50"><tr><th className="th">Class</th><th className="th">Owner</th><th className="th">Platform</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.classes.map((c) => (
                  <tr key={c._id}>
                    <td className="td"><p className="font-medium">{c.name}</p><p className="text-xs text-slate-500">{c.courseCode}</p></td>
                    <td className="td">{c.owner?.name}<p className="text-xs text-slate-500">{c.owner?.email}</p></td>
                    <td className="td">{c.platform === 'zoom' ? 'Zoom' : 'Google Meet'}</td>
                    <td className="td"><Badge value={c.botStatus} /></td>
                    <td className="td whitespace-nowrap text-right">
                      <button className="mr-3 text-sm font-semibold text-indigo-600" onClick={() => view(c)}>View</button>
                      <button className="text-sm font-semibold text-rose-600" onClick={() => setDel(c)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 p-3 text-sm">
            <span className="text-slate-500">Page {data.page || 1} of {data.pages || 1}</span>
            <div className="flex gap-2"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button><button className="btn-ghost" disabled={page >= (data.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
          </div>
        </div>
      )}
      <Modal wide open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.class.name} (${detail.class.courseCode})` : ''}>
        {detail && <>
          <p className="mb-3 text-sm text-slate-500">Owner: {detail.class.owner?.email} · {detail.total} unique usernames</p>
          {detail.usernames.length === 0 ? <Empty title="No usernames collected" /> :
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-sm">{detail.usernames.map((n) => <li key={n} className="px-3 py-2">{n}</li>)}</ul>}
        </>}
      </Modal>
      <ConfirmDialog open={!!del} danger busy={busy} title="Remove this class?" confirmLabel="Remove"
        message="The class and all its collected usernames will be permanently deleted." onConfirm={remove} onClose={() => setDel(null)} />
    </div>
  );
}
