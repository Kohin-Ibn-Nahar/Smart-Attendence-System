import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, download } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Badge, ConfirmDialog, Empty, PageLoader } from '../../components/ui';

const ACTIVE = ['PENDING', 'CONNECTING', 'RUNNING'];
const HELP = {
  ACCESS_REQUIRED: 'This integration needs authorization or host consent before participant usernames can be read. Nothing has been collected, and no data is invented.',
  FAILED: 'The integration stopped. Check the message above and try starting again.',
};

export default function ClassDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [cls, setCls] = useState(null);
  const [names, setNames] = useState([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    try { const d = await api(`/classes/${id}`); setCls(d.class); setNames(d.usernames); }
    catch (e) { toast.error(e.message); nav('/cr/classes'); }
  }, [id, nav]);
  useEffect(() => { load(); }, [load]);

  // Real-time updates
  useEffect(() => {
    const s = getSocket();
    const join = () => s.emit('class:join', id);
    const onName = ({ username }) => setNames((p) => (p.includes(username) ? p : [...p, username].sort((a, b) => a.localeCompare(b))));
    const onStatus = ({ status, message }) => setCls((c) => (c ? { ...c, botStatus: status, botMessage: message } : c));
    s.on('connect', join); s.on('username:new', onName); s.on('bot:status', onStatus);
    if (s.connected) join();
    return () => { s.emit('class:leave', id); s.off('connect', join); s.off('username:new', onName); s.off('bot:status', onStatus); };
  }, [id]);

  const act = async (fn) => { setBusy(true); try { await fn(); } catch (e) { toast.error(e.message); } setBusy(false); };
  const start = () => act(async () => { const d = await api(`/classes/${id}/start`, { method: 'POST' }); setCls(d.class); toast.success('Collection requested'); });
  const stop = () => act(async () => { await api(`/classes/${id}/stop`, { method: 'POST' }); toast.success('Stopping…'); });
  const exportCsv = () => act(() => download(`/classes/${id}/export.csv`, `${cls.courseCode}-usernames.csv`));
  const remove = () => act(async () => { await api(`/classes/${id}`, { method: 'DELETE' }); toast.success('Class deleted'); nav('/cr/classes'); });
  const clear = () => act(async () => { await api(`/classes/${id}/usernames`, { method: 'DELETE' }); setNames([]); setConfirm(null); toast.success('Usernames cleared'); });

  if (!cls) return <PageLoader />;
  const active = ACTIVE.includes(cls.botStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{cls.name}</h1>
          <p className="text-sm text-slate-500">{cls.courseCode} · {cls.platform === 'zoom' ? 'Zoom' : 'Google Meet'} · <span className="break-all">{cls.meetingUrl}</span></p>
        </div>
        <div className="flex flex-wrap gap-2">
          {active ? <button className="btn-danger" disabled={busy} onClick={stop}>Stop collection</button>
                  : <button className="btn-primary" disabled={busy} onClick={start}>Start collection</button>}
          <button className="btn-ghost" disabled={busy || names.length === 0} onClick={exportCsv}>Export CSV</button>
          <button className="btn-ghost" disabled={active || names.length === 0} onClick={() => setConfirm('clear')}>Clear usernames</button>
          <button className="btn-ghost text-rose-600" disabled={active} onClick={() => setConfirm('delete')}>Delete class</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-5"><p className="text-sm text-slate-500">Integration status</p>
          <div className="mt-2"><Badge value={cls.botStatus} /></div>
          {cls.botMessage && <p className="mt-3 text-sm text-slate-600">{cls.botMessage}</p>}
          {HELP[cls.botStatus] && <p className="mt-2 text-xs text-slate-500">{HELP[cls.botStatus]}</p>}
        </div>
        <div className="card p-5"><p className="text-sm text-slate-500">Total unique participants</p><p className="mt-2 text-3xl font-bold text-indigo-600">{names.length}</p></div>
        <div className="card p-5"><p className="text-sm text-slate-500">Rule</p><p className="mt-2 text-sm text-slate-600">Only usernames are stored. Names stay saved after someone leaves, and duplicates are ignored.</p></div>
      </div>

      <div className="card">
        <div className="border-b border-slate-200 p-4"><h2 className="font-semibold">Collected usernames</h2></div>
        {names.length === 0 ? <Empty title="No usernames collected yet" hint="Start collection once your meeting is live and the platform authorization is in place." /> : (
          <ul className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0">
            {names.map((n, i) => <li key={n} className="flex gap-3 border-slate-100 px-4 py-2.5 text-sm sm:border-b"><span className="w-8 text-slate-400">{i + 1}</span>{n}</li>)}
          </ul>
        )}
      </div>

      <ConfirmDialog open={confirm === 'delete'} danger title="Delete class?" confirmLabel="Delete" busy={busy}
        message="This permanently deletes the class and all collected usernames." onConfirm={remove} onClose={() => setConfirm(null)} />
      <ConfirmDialog open={confirm === 'clear'} danger title="Clear all usernames?" confirmLabel="Clear" busy={busy}
        message="All collected usernames for this class will be removed." onConfirm={clear} onClose={() => setConfirm(null)} />
    </div>
  );
}
