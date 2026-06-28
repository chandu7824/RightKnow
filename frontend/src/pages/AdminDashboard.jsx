import { useState, useEffect, useCallback } from 'react';
import {
  Users, Building2, ShieldCheck, Clock, CheckCircle2, XCircle,
  Search, ChevronLeft, ChevronRight, Trash2, Eye, Check, X,
  BarChart3, AlertCircle, Plus, Pencil, Save, RefreshCw,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const SPECIALISATION_OPTIONS = [
  'Criminal Law','Family Law','Consumer Protection','Labour Law','Tenant Rights',
  'Property Law','Human Rights','Cyber Law','Immigration Law','Domestic Violence',
  'Child Rights','Women Rights','RTI / Public Interest','Environmental Law',
];

const TABS = [
  { key: 'overview', label: 'Overview', icon: BarChart3 },
  { key: 'users',    label: 'Users',    icon: Users },
  { key: 'legalaid', label: 'Legal Aids', icon: Building2 },
  { key: 'add',      label: 'Add Legal Aid', icon: Plus },
];

/* ── Stat Card ── */
function StatCard({ label, value, icon: Icon, color = 'primary', sub }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    green:   'bg-green-50 text-green-600',
    amber:   'bg-amber-50 text-amber-600',
    red:     'bg-red-50 text-red-600',
    neutral: 'bg-neutral-100 text-neutral-600',
  };
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-2xl font-display font-700 text-neutral-900">{value ?? '—'}</p>
        <p className="text-sm text-neutral-500">{label}</p>
        {sub && <p className="text-xs text-neutral-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

/* ── Status Badge ── */
function StatusBadge({ status }) {
  const map = {
    pending:  'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-green-50 text-green-700 border-green-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span className={`badge border text-xs ${map[status] || 'bg-neutral-100 text-neutral-500'}`}>
      {status}
    </span>
  );
}

/* ── Pagination ── */
function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      <button onClick={() => onPage(page - 1)} disabled={page === 1}
        className="btn-secondary p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
      <span className="text-sm text-neutral-600">Page {page} of {pages}</span>
      <button onClick={() => onPage(page + 1)} disabled={page === pages}
        className="btn-secondary p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   OVERVIEW TAB
═══════════════════════════════════════════════════════════ */
function OverviewTab() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/admin/stats').then(r => setStats(r.data)).catch(() => toast.error('Could not load stats.'));
  }, []);

  return (
    <div>
      <h2 className="font-display font-700 text-xl text-neutral-900 mb-5">Platform Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Users" value={stats?.totalUsers} icon={Users} color="primary" />
        <StatCard label="Total Cases Submitted" value={stats?.totalCases} icon={BarChart3} color="neutral" />
        <StatCard label="Approved Legal Aids" value={stats?.approvedLegalAids} icon={CheckCircle2} color="green" />
        <StatCard label="Pending Reviews" value={stats?.pendingLegalAids} icon={Clock} color="amber"
          sub={stats?.pendingLegalAids > 0 ? 'Action required' : 'All clear'} />
        <StatCard label="Total Legal Aid Orgs" value={stats?.totalLegalAids} icon={Building2} color="primary" />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   USERS TAB
═══════════════════════════════════════════════════════════ */
function UsersTab() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.set('search', search);
      if (role) params.set('role', role);
      const r = await api.get(`/admin/users?${params}`);
      setUsers(r.data.users); setTotal(r.data.total);
      setPages(r.data.pages);
    } catch { toast.error('Failed to load users.'); }
    finally { setLoading(false); }
  }, [page, search, role]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success('User deleted.'); setConfirmDelete(null); load();
    } catch { toast.error('Delete failed.'); }
  };

  const handleSuspend = async (id, suspended) => {
    try {
      await api.patch(`/admin/users/${id}`, { suspended: !suspended });
      toast.success(suspended ? 'User unsuspended.' : 'User suspended.'); load();
    } catch { toast.error('Update failed.'); }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input className="input-field pl-9 py-2" placeholder="Search by name or email…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input-field py-2 w-40" value={role} onChange={e => { setRole(e.target.value); setPage(1); }}>
          <option value="">All roles</option>
          <option value="user">Users</option>
          <option value="legalaid">Legal Aids</option>
        </select>
        <button onClick={load} className="btn-secondary p-2"><RefreshCw size={16} /></button>
      </div>

      <p className="text-sm text-neutral-400 mb-3">{total} total accounts</p>

      <div className="overflow-x-auto rounded-xl border border-neutral-100">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 border-b border-neutral-100">
            <tr>
              {['Name', 'Email', 'Role', 'Joined', 'Status', 'Actions'].map(h => (
                <th key={h} className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wide px-4 py-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-50">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-neutral-400">Loading…</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-neutral-400">No users found.</td></tr>
            ) : users.map(u => (
              <tr key={u._id} className="hover:bg-neutral-50 transition-colors">
                <td className="px-4 py-3 font-medium text-neutral-800">{u.name}</td>
                <td className="px-4 py-3 text-neutral-600">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`badge border text-xs ${u.role === 'legalaid' ? 'bg-primary-50 text-primary-700 border-primary-100' : 'bg-neutral-100 text-neutral-600 border-neutral-200'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-neutral-500">{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-3">
                  {u.suspended
                    ? <span className="badge bg-red-50 text-red-600 border border-red-200">Suspended</span>
                    : <span className="badge bg-green-50 text-green-600 border border-green-200">Active</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <button title={u.suspended ? 'Unsuspend' : 'Suspend'}
                      onClick={() => handleSuspend(u._id, u.suspended)}
                      className={`p-1.5 rounded-lg border transition-colors ${u.suspended ? 'border-green-200 text-green-600 hover:bg-green-50' : 'border-amber-200 text-amber-600 hover:bg-amber-50'}`}>
                      {u.suspended ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    </button>
                    <button title="Delete user" onClick={() => setConfirmDelete(u)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={pages} onPage={setPage} />

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl3 shadow-card p-6 max-w-sm w-full">
            <h3 className="font-display font-700 text-lg text-neutral-900 mb-2">Delete user?</h3>
            <p className="text-sm text-neutral-500 mb-5">
              This will permanently delete <strong>{confirmDelete.name}</strong> and all their cases. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete._id)} className="flex-1 justify-center inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-all">
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   LEGAL AID TAB
═══════════════════════════════════════════════════════════ */
function LegalAidTab() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [spec, setSpec] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (spec) params.set('specialisation', spec);
      const r = await api.get(`/admin/legalaid?${params}`);
      setItems(r.data.legalAids); setTotal(r.data.total); setPages(r.data.pages);
    } catch { toast.error('Failed to load.'); }
    finally { setLoading(false); }
  }, [page, search, status, spec]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (id) => {
    try {
      await api.patch(`/admin/legalaid/${id}`, { status: 'approved' });
      toast.success('Legal aid approved.'); load(); if (selected?._id === id) setSelected(s => ({ ...s, status: 'approved' }));
    } catch { toast.error('Action failed.'); }
  };

  const handleReject = async (id, adminNote) => {
    try {
      await api.patch(`/admin/legalaid/${id}`, { status: 'rejected', adminNote });
      toast.success('Legal aid rejected.'); load(); if (selected?._id === id) setSelected(s => ({ ...s, status: 'rejected', adminNote }));
    } catch { toast.error('Action failed.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this legal aid permanently?')) return;
    try {
      await api.delete(`/admin/legalaid/${id}`);
      toast.success('Deleted.'); load(); setSelected(null);
    } catch { toast.error('Delete failed.'); }
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      await api.patch(`/admin/legalaid/${editForm._id}`, editForm);
      toast.success('Updated.'); setEditing(false); load();
      setSelected({ ...editForm });
    } catch { toast.error('Save failed.'); }
    finally { setSaving(false); }
  };

  const toggleSpec = (s) => setEditForm(f => ({
    ...f,
    specialisations: f.specialisations?.includes(s)
      ? f.specialisations.filter(x => x !== s)
      : [...(f.specialisations || []), s],
  }));

  return (
    <div className="flex gap-5 h-full">
      {/* List */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input className="input-field pl-9 py-2" placeholder="Search by name, city, pincode…"
              value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input-field py-2 w-36" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select className="input-field py-2 w-44" value={spec} onChange={e => { setSpec(e.target.value); setPage(1); }}>
            <option value="">All specialisations</option>
            {SPECIALISATION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={load} className="btn-secondary p-2"><RefreshCw size={16} /></button>
        </div>

        <p className="text-sm text-neutral-400 mb-3">{total} total organisations</p>

        <div className="space-y-2">
          {loading ? (
            <div className="text-center py-8 text-neutral-400">Loading…</div>
          ) : items.length === 0 ? (
            <div className="text-center py-8 text-neutral-400">No legal aids found.</div>
          ) : items.map(item => (
            <div key={item._id}
              onClick={() => { setSelected(item); setEditing(false); setEditForm(item); }}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${selected?._id === item._id ? 'border-primary-300 bg-primary-50' : 'border-neutral-100 bg-white hover:border-neutral-200'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-neutral-800 truncate">{item.name}</p>
                  <p className="text-xs text-neutral-500 mt-0.5 truncate">{item.city || item.pincode} · {item.phone}</p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {item.specialisations?.slice(0, 3).map(s => (
                      <span key={s} className="badge bg-primary-50 text-primary-600 border border-primary-100 text-[10px]">{s}</span>
                    ))}
                    {item.specialisations?.length > 3 && (
                      <span className="badge bg-neutral-100 text-neutral-500 text-[10px]">+{item.specialisations.length - 3}</span>
                    )}
                  </div>
                </div>
                <StatusBadge status={item.status} />
              </div>
            </div>
          ))}
        </div>
        <Pagination page={page} pages={pages} onPage={setPage} />
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="w-80 flex-shrink-0 bg-white border border-neutral-100 rounded-xl3 p-5 self-start sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-600 text-base text-neutral-900">Details</h3>
            <button onClick={() => setSelected(null)} className="text-neutral-400 hover:text-neutral-600"><X size={16} /></button>
          </div>

          {!editing ? (
            <>
              <div className="space-y-3 text-sm">
                <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">Organisation</p><p className="text-neutral-800 font-medium mt-0.5">{selected.name}</p></div>
                <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">Email</p><p className="text-neutral-700 mt-0.5">{selected.email || '—'}</p></div>
                <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">Phone</p><p className="text-neutral-700 mt-0.5">{selected.phone}</p></div>
                <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">Address</p><p className="text-neutral-700 mt-0.5">{selected.address}</p></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">Pincode</p><p className="text-neutral-700 mt-0.5">{selected.pincode}</p></div>
                  <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">City</p><p className="text-neutral-700 mt-0.5">{selected.city || '—'}</p></div>
                </div>
                <div>
                  <p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide mb-1.5">Specialisations</p>
                  <div className="flex flex-wrap gap-1">
                    {selected.specialisations?.map(s => <span key={s} className="badge bg-primary-50 text-primary-700 border border-primary-100">{s}</span>)}
                  </div>
                </div>
                {selected.description && <div><p className="text-xs text-neutral-400 font-semibold uppercase tracking-wide">Description</p><p className="text-neutral-600 mt-0.5">{selected.description}</p></div>}
                {selected.adminNote && <div className="p-2 bg-red-50 rounded-lg"><p className="text-xs text-red-700"><strong>Admin note:</strong> {selected.adminNote}</p></div>}
              </div>

              {/* Actions */}
              <div className="mt-5 space-y-2">
                {selected.status !== 'approved' && (
                  <button onClick={() => handleApprove(selected._id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl text-sm transition-colors">
                    <Check size={15} /> Approve
                  </button>
                )}
                {selected.status !== 'rejected' && (
                  <button onClick={() => {
                    const note = window.prompt('Reason for rejection (optional):') || '';
                    handleReject(selected._id, note);
                  }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl text-sm transition-colors">
                    <X size={15} /> Reject
                  </button>
                )}
                <button onClick={() => setEditing(true)}
                  className="w-full btn-secondary justify-center text-sm gap-2">
                  <Pencil size={14} /> Edit Details
                </button>
                <button onClick={() => handleDelete(selected._id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 font-semibold rounded-xl text-sm transition-colors">
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </>
          ) : (
            /* Edit form */
            <div className="space-y-3 text-sm">
              {[['Organisation name', 'name'], ['Phone', 'phone'], ['Address', 'address'], ['Pincode', 'pincode']].map(([label, field]) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1">{label}</label>
                  {field === 'address' ? (
                    <textarea rows={2} className="input-field text-sm resize-none py-2"
                      value={editForm[field] || ''} onChange={e => setEditForm({ ...editForm, [field]: e.target.value })} />
                  ) : (
                    <input className="input-field text-sm py-2" value={editForm[field] || ''}
                      onChange={e => setEditForm({ ...editForm, [field]: e.target.value })} />
                  )}
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Specialisations</label>
                <div className="flex flex-wrap gap-1.5">
                  {SPECIALISATION_OPTIONS.map(s => {
                    const sel = editForm.specialisations?.includes(s);
                    return (
                      <button key={s} type="button" onClick={() => toggleSpec(s)}
                        className={`px-2 py-1 rounded-full text-xs border transition-all ${sel ? 'bg-primary-500 text-white border-primary-500' : 'bg-white text-neutral-600 border-neutral-200'}`}>
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1">Admin note</label>
                <input className="input-field text-sm py-2" value={editForm.adminNote || ''}
                  onChange={e => setEditForm({ ...editForm, adminNote: e.target.value })}
                  placeholder="Internal note…" />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setEditing(false)} className="btn-secondary flex-1 justify-center text-sm py-2"><X size={14} /></button>
                <button onClick={handleSaveEdit} disabled={saving} className="btn-primary flex-1 justify-center text-sm py-2 disabled:opacity-50">
                  <Save size={14} className="mr-1" />{saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   ADD LEGAL AID TAB
═══════════════════════════════════════════════════════════ */
function AddLegalAidTab() {
  const EMPTY = { name:'', email:'', phone:'', address:'', pincode:'', description:'', specialisations:[], isGovernment: true };
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const toggleSpec = (s) => setForm(f => ({
    ...f,
    specialisations: f.specialisations.includes(s) ? f.specialisations.filter(x => x !== s) : [...f.specialisations, s],
  }));

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.specialisations.length) return toast.error('Select at least one specialisation.');
    if (!/^\d{6}$/.test(form.pincode)) return toast.error('Enter a valid 6-digit pincode.');
    setSaving(true);
    try {
      await api.post('/admin/legalaid', form);
      toast.success('Legal aid added and auto-approved.');
      setForm(EMPTY);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add.');
    } finally { setSaving(false); }
  };

  return (
    <div className="max-w-xl">
      <h2 className="font-display font-700 text-xl text-neutral-900 mb-2">Add Legal Aid / NGO</h2>
      <p className="text-sm text-neutral-500 mb-6">Manually add government or well-known organisations. These are auto-approved.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Organisation name *</label>
            <input required className="input-field" value={form.name} onChange={set('name')} placeholder="e.g. DLSA Hyderabad" />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Phone *</label>
            <input required className="input-field" value={form.phone} onChange={set('phone')} placeholder="Contact number" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email <span className="text-neutral-400">(optional)</span></label>
          <input type="email" className="input-field" value={form.email} onChange={set('email')} placeholder="org@example.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1.5">Address *</label>
          <textarea rows={2} required className="input-field resize-none" value={form.address} onChange={set('address')} placeholder="Full address" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Pincode *</label>
            <input required inputMode="numeric" maxLength={6} className="input-field" value={form.pincode} onChange={set('pincode')} placeholder="6-digit" />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Type</label>
            <select className="input-field" value={form.isGovernment} onChange={e => setForm({ ...form, isGovernment: e.target.value === 'true' })}>
              <option value="true">Government / DLSA</option>
              <option value="false">NGO / Private</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1.5">Description <span className="text-neutral-400">(optional)</span></label>
          <textarea rows={2} className="input-field resize-none" value={form.description} onChange={set('description')} />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">Specialisations *</label>
          <div className="flex flex-wrap gap-2">
            {SPECIALISATION_OPTIONS.map(s => {
              const sel = form.specialisations.includes(s);
              return (
                <button key={s} type="button" onClick={() => toggleSpec(s)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${sel ? 'bg-primary-500 text-white border-primary-500' : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300'}`}>
                  {s}
                </button>
              );
            })}
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary py-3 px-8 disabled:opacity-50">
          {saving ? 'Adding…' : 'Add Legal Aid'}
        </button>
      </form>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN ADMIN DASHBOARD
═══════════════════════════════════════════════════════════ */
export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-accent-100 rounded-xl flex items-center justify-center">
          <ShieldCheck size={20} className="text-accent-600" />
        </div>
        <div>
          <h1 className="font-display font-700 text-2xl text-neutral-900">Admin Panel</h1>
          <p className="text-sm text-neutral-500">Manage users, legal aids, and platform data.</p>
        </div>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 bg-neutral-100 p-1 rounded-xl mb-8 w-fit">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === key ? 'bg-white text-neutral-900 shadow-soft' : 'text-neutral-500 hover:text-neutral-700'
            }`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'overview'  && <OverviewTab />}
      {tab === 'users'     && <UsersTab />}
      {tab === 'legalaid'  && <LegalAidTab />}
      {tab === 'add'       && <AddLegalAidTab />}
    </div>
  );
}
