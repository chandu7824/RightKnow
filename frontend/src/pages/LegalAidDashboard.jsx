import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Building2, Phone, MapPin, Tag, Clock, CheckCircle2, XCircle, AlertCircle, Pencil, Save, X } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const SPECIALISATION_OPTIONS = [
  'Criminal Law','Family Law','Consumer Protection','Labour Law','Tenant Rights',
  'Property Law','Human Rights','Cyber Law','Immigration Law','Domestic Violence',
  'Child Rights','Women Rights','RTI / Public Interest','Environmental Law',
];

const STATUS_CONFIG = {
  pending:  { icon: Clock,         color: 'text-amber-600',  bg: 'bg-amber-50 border-amber-200',  label: 'Pending Review' },
  approved: { icon: CheckCircle2,  color: 'text-green-600',  bg: 'bg-green-50 border-green-200',  label: 'Approved & Live' },
  rejected: { icon: XCircle,       color: 'text-red-600',    bg: 'bg-red-50 border-red-200',      label: 'Rejected' },
};

export default function LegalAidDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  useEffect(() => {
    api.get('/legalaid/profile')
      .then(res => { setProfile(res.data); setForm(res.data); })
      .catch(() => toast.error('Could not load profile.'))
      .finally(() => setLoading(false));
  }, []);

  const toggleSpec = (s) => {
    setForm(prev => ({
      ...prev,
      specialisations: prev.specialisations?.includes(s)
        ? prev.specialisations.filter(x => x !== s)
        : [...(prev.specialisations || []), s],
    }));
  };

  const handleSave = async () => {
    if (!form.specialisations?.length) return toast.error('Select at least one specialisation.');
    setSaving(true);
    try {
      await api.patch('/legalaid/profile', {
        name: form.name,
        phone: form.phone,
        address: form.address,
        description: form.description,
        specialisations: form.specialisations,
      });
      setProfile({ ...profile, ...form, status: 'pending' });
      toast.success('Profile updated. Pending re-review.');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed.');
    } finally { setSaving(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
    </div>
  );

  if (!profile) return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <AlertCircle size={40} className="text-neutral-300 mx-auto mb-3" />
      <p className="text-neutral-500">No legal aid profile found for your account.</p>
    </div>
  );

  const { icon: StatusIcon, color: statusColor, bg: statusBg, label: statusLabel } = STATUS_CONFIG[profile.status] || STATUS_CONFIG.pending;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display font-700 text-2xl text-neutral-900">Legal Aid Dashboard</h1>
          <p className="text-neutral-500 text-sm mt-1">Manage your organisation profile on RightKnow.</p>
        </div>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="btn-secondary gap-2">
            <Pencil size={15} /> Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => { setEditing(false); setForm(profile); }} className="btn-secondary gap-2">
              <X size={15} /> Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className="btn-primary gap-2 disabled:opacity-50">
              <Save size={15} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      {/* Status banner */}
      <div className={`flex items-center gap-3 p-4 rounded-xl border mb-6 ${statusBg}`}>
        <StatusIcon size={20} className={statusColor} />
        <div>
          <p className={`font-semibold text-sm ${statusColor}`}>{statusLabel}</p>
          {profile.status === 'pending' && (
            <p className="text-xs text-amber-700 mt-0.5">Your profile is being reviewed by our admin team. This usually takes 1–2 business days.</p>
          )}
          {profile.status === 'approved' && (
            <p className="text-xs text-green-700 mt-0.5">Your organisation is live and visible to users searching in your area.</p>
          )}
          {profile.status === 'rejected' && (
            <p className="text-xs text-red-700 mt-0.5">
              {profile.adminNote ? `Admin note: ${profile.adminNote}` : 'Your profile was not approved. Edit and resubmit for review.'}
            </p>
          )}
        </div>
      </div>

      {/* Profile card */}
      <div className="card space-y-5">
        {/* Org name */}
        <div>
          <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Organisation Name</label>
          {editing ? (
            <input className="input-field" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
          ) : (
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-primary-500" />
              <span className="font-semibold text-neutral-800">{profile.name}</span>
            </div>
          )}
        </div>

        {/* Address */}
        <div>
          <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Address</label>
          {editing ? (
            <textarea rows={2} className="input-field resize-none" value={form.address || ''}
              onChange={e => setForm({ ...form, address: e.target.value })} />
          ) : (
            <div className="flex items-start gap-2">
              <MapPin size={16} className="text-primary-500 mt-0.5 flex-shrink-0" />
              <span className="text-neutral-700">{profile.address}</span>
            </div>
          )}
        </div>

        {/* Pincode / city / state — read-only (admin changes these) */}
        <div className="grid grid-cols-3 gap-4">
          {[['Pincode', profile.pincode], ['City', profile.city || '—'], ['State', profile.state || '—']].map(([label, val]) => (
            <div key={label}>
              <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1">{label}</label>
              <p className="text-neutral-700 text-sm">{val}</p>
            </div>
          ))}
        </div>

        {/* Phone */}
        <div>
          <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Phone</label>
          {editing ? (
            <input className="input-field" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
          ) : (
            <div className="flex items-center gap-2">
              <Phone size={16} className="text-primary-500" />
              <span className="text-neutral-700">{profile.phone}</span>
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">Description</label>
          {editing ? (
            <textarea rows={3} className="input-field resize-none" value={form.description || ''}
              onChange={e => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your organisation's services…" />
          ) : (
            <p className="text-neutral-600 text-sm">{profile.description || <span className="text-neutral-400 italic">No description added.</span>}</p>
          )}
        </div>

        {/* Specialisations */}
        <div>
          <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">
            <Tag size={13} className="inline mr-1 -mt-0.5" /> Specialisations
          </label>
          {editing ? (
            <div className="flex flex-wrap gap-2">
              {SPECIALISATION_OPTIONS.map(s => {
                const selected = form.specialisations?.includes(s);
                return (
                  <button key={s} type="button" onClick={() => toggleSpec(s)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                      selected ? 'bg-primary-500 text-white border-primary-500' : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300'
                    }`}>
                    {s}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {profile.specialisations?.map(s => (
                <span key={s} className="badge bg-primary-50 text-primary-700 border border-primary-100">{s}</span>
              ))}
            </div>
          )}
        </div>

        {/* Email — always read-only */}
        <div className="pt-3 border-t border-neutral-100">
          <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1">Registered Email</label>
          <p className="text-sm text-neutral-600">{profile.email}</p>
        </div>
      </div>
    </div>
  );
}
