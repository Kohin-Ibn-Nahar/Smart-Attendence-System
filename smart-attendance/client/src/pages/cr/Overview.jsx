import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Badge, PageLoader, StatCard, Empty } from '../../components/ui';

export default function Overview() {
  const [classes, setClasses] = useState(null);
  useEffect(() => { api('/classes').then((d) => setClasses(d.classes)).catch(() => setClasses([])); }, []);
  if (!classes) return <PageLoader />;

  const total = classes.reduce((s, c) => s + c.uniqueParticipants, 0);
  const active = classes.filter((c) => ['PENDING', 'CONNECTING', 'RUNNING'].includes(c.botStatus)).length;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Classes" value={classes.length} />
        <StatCard label="Collections in progress" value={active} tone="emerald" />
        <StatCard label="Unique usernames collected" value={total} tone="sky" />
      </div>
      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="font-semibold">Recent classes</h2>
          <Link to="/cr/classes" className="text-sm font-semibold text-indigo-600">View all</Link>
        </div>
        {classes.length === 0 ? <Empty title="No classes yet" hint="Create your first class to start collecting usernames." /> : (
          <ul className="divide-y divide-slate-100">
            {classes.slice(0, 5).map((c) => (
              <li key={c._id}><Link to={`/cr/classes/${c._id}`} className="flex items-center justify-between p-4 hover:bg-slate-50">
                <div><p className="font-medium">{c.name}</p><p className="text-sm text-slate-500">{c.courseCode} · {c.platform === 'zoom' ? 'Zoom' : 'Google Meet'}</p></div>
                <div className="flex items-center gap-3"><span className="text-sm text-slate-500">{c.uniqueParticipants} usernames</span><Badge value={c.botStatus} /></div>
              </Link></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
