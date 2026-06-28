import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import UrgencyBadge from '../components/UrgencyBadge';
import CategoryBadge from '../components/CategoryBadge';
import { Plus, FileText, Trash2, Loader2, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/cases')
      .then(res => setCases(res.data))
      .catch(() => toast.error('Could not load cases.'))
      .finally(() => setLoading(false));
  }, []);

  const deleteCase = async (id) => {
    if (!confirm('Delete this case? This cannot be undone.')) return;
    try {
      await api.delete(`/cases/${id}`);
      setCases(cases.filter(c => c._id !== id));
      toast.success('Case deleted.');
    } catch {
      toast.error('Could not delete case.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-700 text-3xl text-neutral-900">
            Hello, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-neutral-500 mt-1">
            {cases.length === 0
              ? 'No cases yet. Submit your first document to get started.'
              : `You have ${cases.length} case${cases.length > 1 ? 's' : ''} on record.`}
          </p>
        </div>
        <Link to="/submit" className="btn-primary flex-shrink-0">
          <Plus size={16} />
          New Case
        </Link>
      </div>

      {/* Cases */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-500" />
        </div>
      ) : cases.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FolderOpen size={28} className="text-neutral-400" />
          </div>
          <h2 className="font-display font-600 text-neutral-700 mb-2">No cases yet</h2>
          <p className="text-neutral-400 text-sm mb-6">Upload a legal document or describe your situation to get started.</p>
          <Link to="/submit" className="btn-primary">
            <Plus size={16} /> Analyse your first document
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {cases.map(c => (
            <div key={c._id} className="card hover:shadow-soft transition-shadow duration-150 group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FileText size={18} className="text-primary-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap gap-2 mb-2">
                      <CategoryBadge category={c.analysis?.category} />
                      <UrgencyBadge urgency={c.analysis?.urgency} />
                    </div>
                    <p className="text-sm text-neutral-700 line-clamp-2 leading-relaxed">
                      {c.analysis?.summary || c.description || 'Case submitted.'}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1.5">
                      {new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link
                    to={`/case/${c._id}`}
                    className="btn-secondary text-sm py-2 px-3"
                  >
                    View
                  </Link>
                  <button
                    onClick={() => deleteCase(c._id)}
                    className="p-2 text-neutral-300 hover:text-accent-500 transition-colors rounded-lg hover:bg-accent-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
