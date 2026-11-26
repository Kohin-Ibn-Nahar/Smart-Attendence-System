import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Empty, PageLoader } from '../../components/ui';

export default function Audit() {
  const [logs, setLogs] = useState(null);
  useEffect(() => { api('/admin/audit-logs').then((d) => setLogs(d.logs)).catch(() => setLogs([])); }, []);
  if (!logs) return <PageLoader />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Audit log</h1>
      <div className="card overflow-x-auto">
        {logs.length === 0 ? <Empty title="No admin actions recorded yet" /> : (
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50"><tr><th className="th">When</th><th className="th">Admin</th><th className="th">Action</th><th className="th">Target</th><th className="th">Details</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l._id}><td className="td whitespace-nowrap text-slate-500">{new Date(l.createdAt).toLocaleString()}</td><td className="td">{l.adminEmail}</td>
                  <td className="td font-medium">{l.action}</td><td className="td">{l.targetEmail || '—'}</td><td className="td text-xs text-slate-500">{l.details ? JSON.stringify(l.details) : ''}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
