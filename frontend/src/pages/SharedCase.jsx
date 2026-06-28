import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../utils/api';
import UrgencyBadge from '../components/UrgencyBadge';
import CategoryBadge from '../components/CategoryBadge';
import { Scale, Loader2, ShieldCheck, CheckCircle, AlertTriangle } from 'lucide-react';

export default function SharedCase() {
  const { shareId } = useParams();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/cases/share/${shareId}`)
      .then(res => setCaseData(res.data))
      .finally(() => setLoading(false));
  }, [shareId]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-96">
      <Loader2 size={28} className="animate-spin text-primary-500" />
    </div>
  );

  if (!caseData) return (
    <div className="text-center py-20 text-neutral-500">Shared case not found or link has expired.</div>
  );

  const { analysis } = caseData;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Shared notice */}
      <div className="flex items-center gap-2 text-sm text-neutral-500 bg-neutral-100 px-4 py-2.5 rounded-xl">
        <Scale size={15} className="text-primary-500" />
        This is a shared RightKnow case summary. View-only access.
      </div>

      <div className="card">
        <div className="flex flex-wrap gap-2 mb-4">
          <CategoryBadge category={analysis.category} />
          <UrgencyBadge urgency={analysis.urgency} />
        </div>
        <p className="text-neutral-700 text-sm leading-relaxed">{analysis.summary}</p>
        {analysis.urgency === 'High' && (
          <div className="mt-4 flex gap-3 p-4 bg-accent-50 border border-accent-200 rounded-xl">
            <AlertTriangle size={18} className="text-accent-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-accent-700">{analysis.urgencyReason} — National Legal Helpline: <strong>15100</strong></p>
          </div>
        )}
      </div>

      {analysis.userRights?.length > 0 && (
        <div className="card">
          <h2 className="font-display font-600 text-neutral-900 mb-4 flex items-center gap-2">
            <ShieldCheck size={18} className="text-sage-500" /> Rights in This Situation
          </h2>
          <ul className="space-y-2.5">
            {analysis.userRights.map((r, i) => (
              <li key={i} className="flex gap-2.5 items-start">
                <CheckCircle size={16} className="text-sage-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-neutral-700">{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.recommendedActions?.length > 0 && (
        <div className="card bg-primary-50 border border-primary-100">
          <h2 className="font-display font-600 text-neutral-900 mb-4">Recommended Actions</h2>
          <ol className="space-y-3">
            {analysis.recommendedActions.map((a, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className="w-6 h-6 bg-primary-500 text-white rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <span className="text-sm text-neutral-700">{a}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <p className="text-center text-xs text-neutral-400">
        Powered by RightKnow · AI-generated summary. Not a substitute for professional legal advice.
      </p>
    </div>
  );
}
