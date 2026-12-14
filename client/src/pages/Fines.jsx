import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Plus, Search, Download, CircleAlert } from 'lucide-react';

const money = (poisha) => `৳${((poisha || 0) / 100).toLocaleString('en-BD')}`;

export default function Fines() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [paymentFine, setPaymentFine] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [form, setForm] = useState({ member: '', responsibleAdmin: '', category: '', amount: '', week: 'Week 1', month: new Date().getMonth() + 1, year: new Date().getFullYear(), notes: '' });
  const { data: fines = [], isLoading } = useQuery({ queryKey: ['fines'], queryFn: async () => (await api.get('/fines')).data.data });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/categories')).data.data });
  const { data: fineMembers } = useQuery({ queryKey: ['fineMembers'], queryFn: async () => (await api.get('/users', { params: { role: 'MEMBER' } })).data.data });
  const { data: admins } = useQuery({ queryKey: ['admins'], queryFn: async () => (await api.get('/users', { params: { role: 'ADMIN' } })).data.data });
  const { data: paymentHistory = [], isLoading: paymentsLoading, error: paymentsError } = useQuery({
    queryKey: ['finePayments', paymentFine?._id],
    queryFn: async () => (await api.get(`/fines/${paymentFine._id}/payments`)).data.data,
    enabled: Boolean(paymentFine)
  });
  const mutation = useMutation({
    mutationFn: (payload) => api.post('/fines', payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fines'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); setOpen(false); }
  });
  const paymentMutation = useMutation({
    mutationFn: ({ id, payload }) => api.post(`/fines/${id}/payments`, payload),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['fines'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['finePayments', variables.id] });
      setPaymentAmount('');
      setPaymentNote('');
    }
  });
  const filtered = fines.filter((f) => `${f.member?.name} ${f.category?.name}`.toLowerCase().includes(search.toLowerCase()));
  const submit = (e) => { e.preventDefault(); mutation.mutate({ ...form, amount: Number(form.amount), month: Number(form.month), year: Number(form.year) }); };
  const fineTotal = fines.reduce((s, f) => s + f.amountPoisha, 0);
  const paid = fines.reduce((s, f) => s + f.paidPoisha, 0);

  return (
    <div>
      <div className="page-heading"><div><span className="section-kicker">PART B</span><h1>Fine Management</h1><p>Manage fines, partial payments, and balances.</p></div><button className="primary-button" onClick={() => setOpen(true)}><Plus size={18} /> Create fine</button></div>
      <div className="summary-strip"><div><span>Total fines</span><strong>{money(fineTotal)}</strong></div><div><span>Collected</span><strong>{money(paid)}</strong></div><div><span>Outstanding</span><strong>{money(fineTotal - paid)}</strong></div></div>
      <section className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={17} /><input placeholder="Search member or category" value={search} onChange={(e) => setSearch(e.target.value)} /></div><button className="secondary-button" onClick={() => window.print()}><Download size={16} /> Export</button></div>
        <div className="table-scroll"><table><thead><tr><th>Member</th><th>Category</th><th>Admin</th><th>Fine amount</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {isLoading ? <tr><td colSpan="8" className="empty">Loading fines...</td></tr> : filtered.map((f) => {
            const remaining = f.amountPoisha - f.paidPoisha;
            const status = remaining === 0 ? 'paid' : f.paidPoisha ? 'partial' : 'unpaid';
            return <tr key={f._id}><td><div className="person"><div className="person-avatar">{f.member?.name?.slice(0, 1)}</div><strong>{f.member?.name || 'Unassigned'}</strong></div></td><td>{f.category?.name}</td><td>{f.responsibleAdmin?.name || '—'}</td><td className="amount">{money(f.amountPoisha)}</td><td>{money(f.paidPoisha)}</td><td className="amount">{money(remaining)}</td><td><span className={`status ${status}`}>{status}</span></td><td><div className="row-actions">{remaining > 0 && <button className="text-button" onClick={() => setPaymentFine(f)}>Record payment</button>}<button className="text-button" onClick={() => setPaymentFine(f)}>History</button></div></td></tr>;
          })}
          {!isLoading && !filtered.length && <tr><td colSpan="8" className="empty"><CircleAlert size={28} /><strong>No fine records found</strong><span>Created fines will appear here.</span></td></tr>}
        </tbody></table></div>
      </section>
      {open && <div className="modal-backdrop" onMouseDown={() => setOpen(false)}><section className="form-modal" onMouseDown={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="section-kicker">NEW FINE</span><h2>Create fine record</h2></div><button className="icon-button" onClick={() => setOpen(false)}>×</button></div>
        <form className="form-grid" onSubmit={submit}>
          <label>Member<select value={form.member} onChange={(e) => setForm({ ...form, member: e.target.value })} required><option value="">Select member</option>{fineMembers?.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}</select></label>
          <label>Responsible admin<select value={form.responsibleAdmin} onChange={(e) => setForm({ ...form, responsibleAdmin: e.target.value })} required><option value="">Select admin</option>{admins?.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}</select></label>
          <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required><option value="">Select category</option>{categories?.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
          <label>Amount (BDT)<input type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></label>
          <label>Week<input value={form.week} onChange={(e) => setForm({ ...form, week: e.target.value })} required /></label>
          <label>Month<select value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
          <label>Year<input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></label>
          <label className="full-field">Notes or remarks<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
          {mutation.isError && <div className="form-error full-field">{mutation.error.response?.data?.message || 'Unable to save'}</div>}
          <div className="modal-actions full-field"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button><button className="primary-button" disabled={mutation.isPending}>{mutation.isPending ? 'Saving...' : 'Create fine'}</button></div>
        </form>
      </section></div>}
      {paymentFine && <div className="modal-backdrop" onMouseDown={() => setPaymentFine(null)}><section className="form-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head"><div><span className="section-kicker">PAYMENT HISTORY</span><h2>{paymentFine.member?.name} · {paymentFine.category?.name}</h2><p>Remaining balance: {money(paymentFine.amountPoisha - paymentFine.paidPoisha)}</p></div><button className="icon-button" onClick={() => setPaymentFine(null)}>×</button></div>
        {paymentFine.amountPoisha > paymentFine.paidPoisha && <form className="form-grid" onSubmit={(event) => {
          event.preventDefault();
          paymentMutation.mutate({
            id: paymentFine._id,
            payload: { amount: Number(paymentAmount), note: paymentNote || undefined }
          });
        }}>
          <label>Payment amount (BDT)<input type="number" min="0.01" step="0.01" max={(paymentFine.amountPoisha - paymentFine.paidPoisha) / 100} value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} required /></label>
          <label>Note (optional)<input value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} /></label>
          {paymentMutation.isError && <div className="form-error full-field">{paymentMutation.error.response?.data?.message || 'Unable to record payment.'}</div>}
          <div className="modal-actions full-field"><button className="primary-button" disabled={paymentMutation.isPending}>{paymentMutation.isPending ? 'Saving...' : 'Record payment'}</button></div>
        </form>}
        <div className="payment-history">
          <h3>Recorded payments</h3>
          {paymentsError && <div className="form-error">Unable to load payment history.</div>}
          {paymentsLoading ? <p>Loading payment history...</p> : paymentHistory.length ? paymentHistory.map((payment) => <div className="report-row" key={payment._id}><span>{new Date(payment.paymentDate).toLocaleDateString()} · {payment.recordedBy?.name || 'Admin'}{payment.note ? ` · ${payment.note}` : ''}</span><strong>{money(payment.amountPoisha)}</strong></div>) : <p>No payments have been recorded.</p>}
        </div>
      </section></div>}
    </div>
  );
}
