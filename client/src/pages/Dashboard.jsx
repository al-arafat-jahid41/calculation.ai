import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { ArrowUpRight, WalletCards, Users, CircleAlert, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const money = (poisha) => `৳${((poisha || 0) / 100).toLocaleString('en-BD')}`;

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get('/dashboard')).data.data
  });
  const { data: reportData } = useQuery({
    queryKey: ['reportSummary'],
    queryFn: async () => (await api.get('/reports/summary')).data.data
  });
  const d = data || {};
  const chartData = (reportData?.contributionSummary || []).slice(-6).map((row) => ({
    month: new Date(row._id.year, row._id.month - 1).toLocaleString('en', { month: 'short' }),
    value: row.amount / 100
  }));

  return (
    <div>
      <div className="page-heading">
        <div><span className="section-kicker">FINANCIAL OVERVIEW</span><h1>Good morning, Admin</h1><p>Here is what is happening across your organization.</p></div>
        <button className="primary-button" onClick={() => window.print()}>Generate report <ArrowUpRight size={17} /></button>
      </div>
      {error && <div className="form-error">Unable to load live dashboard data. Check your API server and MongoDB connection.</div>}
      <div className="stats-grid">
        <StatCard icon={WalletCards} label="Total contributions" value={isLoading ? '—' : money(d.totalContributions)} trend="+12.5%" color="green" />
        <StatCard icon={TrendingUp} label="This month" value={isLoading ? '—' : money(d.thisMonth)} trend="+8.2%" color="gold" />
        <StatCard icon={CircleAlert} label="Outstanding fines" value={isLoading ? '—' : money(d.fineOutstanding)} trend="Needs attention" color="red" />
        <StatCard icon={Users} label="Active members" value={isLoading ? '—' : d.members || 0} trend={`${d.teams || 0} teams`} color="blue" />
      </div>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head"><div><span className="section-kicker">CONTRIBUTIONS</span><h2>Income overview</h2></div><button className="select-button">Last 6 months</button></div>
          <div className="chart-wrap">
            {!chartData.length && <div className="chart-empty">Contribution data will appear here once recorded.</div>}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs><linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#174e3b" stopOpacity={0.22}/><stop offset="95%" stopColor="#174e3b" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0ec" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8a938d', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a938d', fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#174e3b" strokeWidth={3} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel quick-panel">
          <div className="panel-head"><div><span className="section-kicker">QUICK ACTION</span><h2>Record activity</h2></div></div>
          <a className="quick-action" href="/contributions"><span className="quick-icon green"><WalletCards size={20} /></span><div><strong>Add contribution</strong><small>Record a monthly payment</small></div><span>→</span></a>
          <a className="quick-action" href="/fines"><span className="quick-icon red"><CircleAlert size={20} /></span><div><strong>Create fine</strong><small>Issue a member fine</small></div><span>→</span></a>
          <a className="quick-action" href="/members"><span className="quick-icon blue"><Users size={20} /></span><div><strong>Manage members</strong><small>Add or edit team members</small></div><span>→</span></a>
        </section>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, trend, color }) {
  return <article className="stat-card"><div className={`stat-icon ${color}`}><Icon size={21} /></div><div className="stat-main"><span>{label}</span><strong>{value}</strong></div><div className={`stat-trend ${color}`}>{trend}</div></article>;
}
