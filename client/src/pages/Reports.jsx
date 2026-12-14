import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { Download, Printer } from 'lucide-react';

export default function Reports() {
  const { data, isLoading, error } = useQuery({ queryKey: ['reportSummary'], queryFn: async () => (await api.get('/reports/summary')).data.data });
  const exportCsv = () => {
    const rows = [
      ['Type', 'Year', 'Month', 'Total BDT', 'Paid BDT'],
      ...(data?.contributionSummary || []).map((row) => ['Contribution', row._id.year, row._id.month, (row.amount / 100).toFixed(2), (row.amount / 100).toFixed(2)]),
      ...(data?.fineSummary || []).map((row) => ['Fine', row._id.year, row._id.month, (row.amount / 100).toFixed(2), (row.paid / 100).toFixed(2)])
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'financial-summary.csv';
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div><div className="page-heading"><div><span className="section-kicker">ANALYTICS</span><h1>Reports & Insights</h1><p>Generate financial summaries for your organization.</p></div><div className="heading-actions"><button className="secondary-button" onClick={() => window.print()}><Printer size={17} /> Print</button><button className="primary-button" onClick={exportCsv} disabled={isLoading || Boolean(error)}><Download size={17} /> Export CSV</button></div></div>
      {error && <div className="form-error">Unable to load report data. Check your connection and try again.</div>}
      <div className="report-grid">
        <section className="panel"><div className="panel-head"><div><span className="section-kicker">CONTRIBUTIONS</span><h2>Monthly summary</h2></div></div>{isLoading ? <div className="report-empty">Loading reports...</div> : data?.contributionSummary?.length ? data.contributionSummary.map(r => <div className="report-row" key={`${r._id.year}-${r._id.month}`}><span>{new Date(r._id.year, r._id.month - 1).toLocaleString('en', { month: 'long', year: 'numeric' })}</span><strong>৳{(r.amount / 100).toLocaleString('en-BD')}</strong></div>) : <div className="report-empty">No contribution data yet</div>}</section>
        <section className="panel"><div className="panel-head"><div><span className="section-kicker">FINES</span><h2>Fine collection</h2></div></div>{isLoading ? <div className="report-empty">Loading reports...</div> : data?.fineSummary?.length ? data.fineSummary.map(r => <div className="report-row" key={`${r._id.year}-${r._id.month}`}><span>{new Date(r._id.year, r._id.month - 1).toLocaleString('en', { month: 'long', year: 'numeric' })}</span><strong>৳{(r.paid / 100).toLocaleString('en-BD')} / ৳{(r.amount / 100).toLocaleString('en-BD')}</strong></div>) : <div className="report-empty">No fine data yet</div>}</section>
      </div>
    </div>
  );
}
