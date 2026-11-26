import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { Badge } from '../../components/ui';

export default function Settings() {
  const [connected, setConnected] = useState(null);
  const [params] = useSearchParams();
  const load = () => api('/integrations/google/status').then((d) => setConnected(d.connected)).catch(() => setConnected(false));
  useEffect(() => { load(); if (params.get('google') === 'connected') toast.success('Google account connected'); }, []); // eslint-disable-line

  const connect = async () => {
    try { const { url } = await api('/integrations/google/auth-url'); window.location.href = url; }
    catch (e) { toast.error(e.message); }
  };
  const disconnect = async () => { await api('/integrations/google', { method: 'DELETE' }); setConnected(false); toast.success('Disconnected'); };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Integrations</h1>
      <div className="card space-y-3 p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Google Meet</h2>
          {connected !== null && <Badge value={connected ? 'active' : 'IDLE'} />}</div>
        <p className="text-sm text-slate-600">Smart Attendance uses the official Google Meet API with your consent. It can only read participants of meetings your Google account is allowed to access (typically meetings you organize).</p>
        {connected ? <button className="btn-ghost" onClick={disconnect}>Disconnect</button> : <button className="btn-primary" onClick={connect}>Connect Google account</button>}
      </div>
      <div className="card space-y-2 p-5">
        <h2 className="font-semibold">Zoom</h2>
        <p className="text-sm text-slate-600">Zoom works through an approved Zoom Marketplace app that the meeting host&apos;s account has authorized. There is nothing to connect here; if the host hasn&apos;t authorized the app, collection shows “Access Required” or receives no names.</p>
      </div>
    </div>
  );
}
