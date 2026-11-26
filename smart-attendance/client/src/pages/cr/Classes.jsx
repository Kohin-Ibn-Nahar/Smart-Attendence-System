import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { Badge, Empty, Modal, PageLoader } from '../../components/ui';

export default function Classes() {
  const [classes, setClasses] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', courseCode: '', platform: 'zoom', meetingUrl: '' });

  const load = () => api('/classes').then((d) => setClasses(d.classes)).catch((e) => { toast.error(e.message); setClasses([]); });
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await api('/classes', { method: 'POST', body: f });
      toast.success('Class created');
      setOpen(false); setF({ name: '', courseCode: '', platform: 'zoom', meetingUrl: '' });
      load();
    } catch (err) { toast.error(err.message); }
    setBusy(false);
  };

  if (!classes) return <PageLoader />;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Classes</h1>
        <button className="btn-primary" onClick={() => setOpen(true)}>+ New class</button>
      </div>
      <div className="card overflow-x-auto">
        {classes.length === 0 ? <Empty title="No classes yet" hint="Click “New class” to add one." /> : (
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50"><tr>
              <th className="th">Class</th><th className="th">Platform</th><th className="th">Usernames</th><th className="th">Status</th><th className="th" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {classes.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50">
                  <td className="td"><p className="font-medium">{c.name}</p><p className="text-xs text-slate-500">{c.courseCode}</p></td>
                  <td className="td">{c.platform === 'zoom' ? 'Zoom' : 'Google Meet'}</td>
                  <td className="td">{c.uniqueParticipants}</td>
                  <td className="td"><Badge value={c.botStatus} /></td>
                  <td className="td text-right"><Link className="font-semibold text-indigo-600" to={`/cr/classes/${c._id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New class">
        <form onSubmit={create} className="space-y-4">
          <div><label className="label">Class name</label><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label">Course code</label><input className="input" required value={f.courseCode} onChange={(e) => setF({ ...f, courseCode: e.target.value })} placeholder="CSE-301" /></div>
          <div><label className="label">Platform</label>
            <select className="input" value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })}>
              <option value="zoom">Zoom</option><option value="meet">Google Meet</option>
            </select></div>
          <div><label className="label">Meeting URL</label>
            <input className="input" required type="url" value={f.meetingUrl} onChange={(e) => setF({ ...f, meetingUrl: e.target.value })}
              placeholder={f.platform === 'zoom' ? 'https://zoom.us/j/123456789' : 'https://meet.google.com/abc-defg-hij'} />
            <p className="mt-1 text-xs text-slate-500">Passcodes and query parameters are stripped before saving.</p></div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={busy}>Create</button></div>
        </form>
      </Modal>
    </div>
  );
}
