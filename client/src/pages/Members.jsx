import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Pencil, Plus, Search, Users } from 'lucide-react';

export default function Members() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', team: '', phone: '', fineMember: '' });
  const { data: members = [], isLoading, error } = useQuery({ queryKey: ['members'], queryFn: async () => (await api.get('/members')).data.data });
  const { data: teams = [] } = useQuery({ queryKey: ['teams'], queryFn: async () => (await api.get('/teams')).data.data });
  const { data: fineMembers = [] } = useQuery({ queryKey: ['fineMembers'], queryFn: async () => (await api.get('/users', { params: { role: 'MEMBER' } })).data.data });
  const mutation = useMutation({
    mutationFn: ({ id, payload }) => id ? api.put(`/members/${id}`, payload) : api.post('/members', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['contributions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['reportSummary'] });
      queryClient.invalidateQueries({ queryKey: ['fineMembers'] });
      queryClient.invalidateQueries({ queryKey: ['fines'] });
      setOpen(false);
      setEditingMember(null);
      setForm({ name: '', team: '', phone: '', fineMember: '' });
    }
  });
  const visibleMembers = members.filter((member) =>
    `${member.name} ${member.team?.name || ''}`.toLowerCase().includes(search.toLowerCase())
  );
  const openEditor = (member = null) => {
    setEditingMember(member);
    setForm(member
      ? { name: member.name, team: member.team?._id || '', phone: member.phone || '', fineMember: member.fineMember?._id || '' }
      : { name: '', team: '', phone: '', fineMember: '' });
    mutation.reset();
    setOpen(true);
  };
  const closeEditor = () => {
    setOpen(false);
    setEditingMember(null);
    mutation.reset();
  };
  const submit = (event) => {
    event.preventDefault();
    mutation.mutate({ id: editingMember?._id, payload: form });
  };

  return (
    <div><div className="page-heading"><div><span className="section-kicker">ORGANIZATION</span><h1>Team Members</h1><p>Manage membership and team assignments.</p></div><button className="primary-button" onClick={() => openEditor()}><Plus size={18} /> Add member</button></div>
      {error && <div className="form-error">Unable to load members. Check your connection and try again.</div>}
      <section className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={17} /><input placeholder="Search members" value={search} onChange={(event) => setSearch(event.target.value)} /></div></div>
        <div className="table-scroll"><table><thead><tr><th>Member</th><th>Team</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {isLoading ? <tr><td colSpan="5" className="empty">Loading members...</td></tr> : visibleMembers.map(m => <tr key={m._id}><td><div className="person"><div className="person-avatar">{m.name?.slice(0, 1)}</div><strong>{m.name}</strong></div></td><td><span className="team-pill">{m.team?.name}</span></td><td>{m.phone || '—'}</td><td><span className="status paid">Active</span></td><td><button className="text-button edit-member" onClick={() => openEditor(m)}><Pencil size={14} /> Edit</button></td></tr>)}
          {!isLoading && !visibleMembers.length && <tr><td colSpan="5" className="empty"><Users size={28} /><strong>No members found</strong></td></tr>}
        </tbody></table></div>
      </section>
      {open && <div className="modal-backdrop" onMouseDown={closeEditor}><section className="form-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head"><div><span className="section-kicker">{editingMember ? 'EDIT MEMBER' : 'NEW MEMBER'}</span><h2>{editingMember ? 'Edit team member' : 'Add team member'}</h2></div><button className="icon-button" onClick={closeEditor}>×</button></div>
        <form className="form-grid" onSubmit={submit}>
          <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" required /></label>
          <label>Team<select value={form.team} onChange={(event) => setForm({ ...form, team: event.target.value })} required><option value="">Select team</option>{teams.map((team) => <option key={team._id} value={team._id}>{team.name}</option>)}</select></label>
          <label className="full-field">Phone (optional)<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label className="full-field">Fine Management member (optional)<select value={form.fineMember} onChange={(event) => setForm({ ...form, fineMember: event.target.value })}><option value="">Keep separate / no link</option>{fineMembers.filter((fineMember) => !members.some((member) => member.fineMember?._id === fineMember._id && member._id !== editingMember?._id)).map((fineMember) => <option key={fineMember._id} value={fineMember._id}>{fineMember.name} · {fineMember.email}</option>)}{editingMember?.fineMember && !fineMembers.some((fineMember) => fineMember._id === editingMember.fineMember._id) && <option value={editingMember.fineMember._id}>{editingMember.fineMember.name} · {editingMember.fineMember.email}</option>}</select></label>
          <p className="full-field form-hint">Linking keeps this member’s name synchronized in Fine Management. Past contributions remain with the team recorded at payment time.</p>
          {mutation.isError && <div className="form-error full-field">{mutation.error.response?.data?.message || `Unable to ${editingMember ? 'update' : 'add'} member.`}</div>}
          <div className="modal-actions full-field"><button type="button" className="secondary-button" onClick={closeEditor}>Cancel</button><button className="primary-button" disabled={mutation.isPending}>{mutation.isPending ? 'Saving...' : editingMember ? 'Save changes' : 'Add member'}</button></div>
        </form>
      </section></div>}
    </div>
  );
}
