import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { PageLoader, StatCard } from '../../components/ui';

export default function Overview() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/admin/stats').then(setS).catch(() => setS({})); }, []);
  if (!s) return <PageLoader />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Registered users" value={s.totalUsers} />
        <StatCard label="Active users" value={s.activeUsers} tone="emerald" />
        <StatCard label="Blocked users" value={s.blockedUsers} tone="rose" />
        <StatCard label="Classes created" value={s.totalClasses} tone="sky" />
        <StatCard label="Participant records" value={s.totalRecords} tone="violet" />
      </div>
    </div>
  );
}
