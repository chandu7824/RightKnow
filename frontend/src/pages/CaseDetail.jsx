import { useEffect, useState, lazy, Suspense } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';
import UrgencyBadge from '../components/UrgencyBadge';
import CategoryBadge from '../components/CategoryBadge';
import {
  AlertTriangle, CheckCircle, ChevronDown, ChevronUp,
  Share2, ArrowLeft, MapPin, ShieldCheck, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

// Lazy-load Leaflet map so it doesn't bloat initial bundle
const NGOMap = lazy(() => import('../components/NGOMap'));

export default function CaseDetail() {
  const { id } = useParams();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedClause, setExpandedClause] = useState(0);
  const [ngos, setNgos] = useState([]);
  const [ngoLoading, setNgoLoading] = useState(false);
  const [pincode, setPincode] = useState('');
  const [userCoords, setUserCoords] = useState(null);

  useEffect(() => {
    api.get(`/cases/${id}`)
      .then(res => setCaseData(res.data))
      .catch(() => toast.error('Could not load case.'))
      .finally(() => setLoading(false));
  }, [id]);

  const shareCase = () => {
    const url = `${window.location.origin}/share/${caseData.shareId}`;
    navigator.clipboard.writeText(url);
    toast.success('Share link copied!');
  };

  const [ngoLocation, setNgoLocation] = useState(null);

  const findNGOs = async () => {
    if (!pincode.match(/^\d{6}$/)) {
      toast.error('Enter a valid 6-digit pincode.');
      return;
    }
    setNgoLoading(true);
    try {
      const res = await api.get(`/ngo?pincode=${pincode}&category=${encodeURIComponent(caseData.analysis.category)}`);
      setNgos(res.data.ngos);
      setUserCoords(res.data.coordinates);
      setNgoLocation(res.data.location || null);
      if (!res.data.ngos.length) {
        toast('No legal aid centres found. Try the national helpline: 15100', { icon: 'ℹ️' });
      } else {
        const loc = res.data.location;
        const locLabel = loc?.city ? `${loc.city}${loc.state ? ', ' + loc.state : ''}` : `pincode ${pincode}`;
        toast.success(`Found ${res.data.ngos.length} legal aid centre${res.data.ngos.length > 1 ? 's' : ''} near ${locLabel}`);
      }
    } catch {
      toast.error('Could not fetch legal aid centres. Please try again.');
    } finally {
      setNgoLoading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-96">
      <Loader2 size={28} className="animate-spin text-primary-500" />
    </div>
  );

  if (!caseData) return (
    <div className="text-center py-20 text-neutral-500">Case not found.</div>
  );

  const { analysis } = caseData;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Back */}
      <Link to="/dashboard" className="btn-ghost text-sm -ml-1">
        <ArrowLeft size={16} /> Back to Dashboard
      </Link>

      {/* Header card */}
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            <CategoryBadge category={analysis.category} />
            <UrgencyBadge urgency={analysis.urgency} />
          </div>
          <button onClick={shareCase} className="btn-ghost text-sm text-neutral-500">
            <Share2 size={15} /> Share
          </button>
        </div>

        <p className="text-neutral-700 text-sm leading-relaxed">{analysis.summary}</p>

        {/* Urgency alert */}
        {analysis.urgency === 'High' && (
          <div className="mt-4 flex gap-3 p-4 bg-accent-50 border border-accent-200 rounded-xl">
            <AlertTriangle size={20} className="text-accent-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-accent-700">Immediate action required</p>
              <p className="text-sm text-accent-600 mt-0.5">{analysis.urgencyReason}</p>
              <p className="text-sm text-accent-600 mt-1 font-medium">National Legal Helpline: <strong>15100</strong> (toll-free)</p>
            </div>
          </div>
        )}
        {analysis.urgency === 'Medium' && analysis.urgencyReason && (
          <div className="mt-4 flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-700">{analysis.urgencyReason}</p>
          </div>
        )}

        <p className="text-xs text-neutral-400 mt-4">
          Submitted {new Date(caseData.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Clauses */}
      {analysis.clauses?.length > 0 && (
        <div className="card space-y-0 p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-100">
            <h2 className="font-display font-600 text-neutral-900">Document Clauses Explained</h2>
            <p className="text-sm text-neutral-400 mt-0.5">Each clause shown with its plain-language meaning</p>
          </div>
          {analysis.clauses.map((clause, i) => (
            <div key={i} className="border-b border-neutral-100 last:border-0">
              <button
                className="w-full text-left px-6 py-4 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors"
                onClick={() => setExpandedClause(expandedClause === i ? -1 : i)}
              >
                <span className="font-medium text-neutral-800 text-sm">{clause.title}</span>
                {expandedClause === i ? <ChevronUp size={16} className="text-neutral-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-neutral-400 flex-shrink-0" />}
              </button>
              {expandedClause === i && (
                <div className="px-6 pb-5 grid sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200">
                    <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-2">Original</p>
                    <p className="text-sm text-neutral-600 italic leading-relaxed">"{clause.original}"</p>
                  </div>
                  <div className="p-4 bg-primary-50 rounded-xl border border-primary-100">
                    <p className="text-xs font-semibold text-primary-600 uppercase tracking-wide mb-2">What it means</p>
                    <p className="text-sm text-neutral-700 leading-relaxed">{clause.plain}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Your rights */}
      {analysis.userRights?.length > 0 && (
        <div className="card">
          <h2 className="font-display font-600 text-neutral-900 mb-4 flex items-center gap-2">
            <ShieldCheck size={18} className="text-sage-500" />
            Your Rights in This Situation
          </h2>
          <ul className="space-y-2.5">
            {analysis.userRights.map((right, i) => (
              <li key={i} className="flex gap-2.5 items-start">
                <CheckCircle size={16} className="text-sage-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-neutral-700">{right}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommended actions */}
      {analysis.recommendedActions?.length > 0 && (
        <div className="card bg-primary-50 border border-primary-100">
          <h2 className="font-display font-600 text-neutral-900 mb-4">Recommended Actions</h2>
          <ol className="space-y-3">
            {analysis.recommendedActions.map((action, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className="w-6 h-6 bg-primary-500 text-white rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="text-sm text-neutral-700">{action}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* NGO Finder */}
      <div className="card">
        <h2 className="font-display font-600 text-neutral-900 mb-1 flex items-center gap-2">
          <MapPin size={18} className="text-primary-500" />
          Find Free Legal Aid Near You
        </h2>
        <p className="text-sm text-neutral-400 mb-4">
          Enter your pincode to find legal aid centres for {analysis.category}.
          {ngoLocation?.city && (
            <span className="ml-1 text-primary-500 font-medium">
              📍 Showing results near {ngoLocation.city}{ngoLocation.state ? `, ${ngoLocation.state}` : ''}
            </span>
          )}
        </p>
        <div className="flex gap-3">
          <input
            className="input-field flex-1"
            placeholder="6-digit pincode (e.g. 500001)"
            maxLength={6}
            value={pincode}
            onChange={e => setPincode(e.target.value.replace(/\D/g, ''))}
          />
          <button
            onClick={findNGOs}
            disabled={ngoLoading}
            className="btn-primary flex-shrink-0"
          >
            {ngoLoading ? <Loader2 size={16} className="animate-spin" /> : 'Find'}
          </button>
        </div>

        {ngos.length > 0 && (
          <div className="mt-5">
            {/* Leaflet map — lazy loaded, OSM tiles, no API key */}
            <Suspense fallback={
              <div className="h-64 rounded-xl bg-neutral-100 flex items-center justify-center">
                <Loader2 size={22} className="animate-spin text-primary-400" />
              </div>
            }>
              <NGOMap ngos={ngos} userCoords={userCoords} />
            </Suspense>

            {/* Cards below map */}
            <div className="space-y-3 mt-4">
              {ngos.map((ngo, i) => (
                <div key={i} className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl hover:border-primary-200 hover:bg-primary-50/30 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-neutral-900 text-sm">{ngo.name}</p>
                        {ngo.isGovernment && (
                          <span className="inline-flex items-center gap-1 text-xs text-sage-500 font-medium bg-sage-50 border border-sage-200 px-2 py-0.5 rounded-full">
                            <ShieldCheck size={11} /> Govt.
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500 mt-1 leading-relaxed">{ngo.address}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {ngo.specialisations?.map(s => (
                          <span key={s} className="badge bg-white text-neutral-500 border border-neutral-200 text-xs">{s}</span>
                        ))}
                      </div>
                    </div>
                    <a
                      href={`tel:${ngo.phone}`}
                      className="flex-shrink-0 inline-flex items-center gap-1.5 text-sm font-bold text-primary-600 hover:text-primary-700 bg-primary-50 border border-primary-100 px-3 py-1.5 rounded-lg hover:bg-primary-100 transition-colors"
                    >
                      📞 {ngo.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-neutral-400 mt-3 flex items-center gap-1">
              <MapPin size={11} /> Map powered by{' '}
              <a href="https://www.openstreetmap.org" target="_blank" rel="noopener noreferrer" className="underline hover:text-neutral-600">
                OpenStreetMap
              </a>
              {' '}· Geocoding by{' '}
              <a href="https://nominatim.org" target="_blank" rel="noopener noreferrer" className="underline hover:text-neutral-600">
                Nominatim
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
