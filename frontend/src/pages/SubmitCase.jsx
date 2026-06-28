import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { Upload, FileText, X, Loader2, Globe } from 'lucide-react';
import toast from 'react-hot-toast';

const LANGUAGES = ['English', 'Hindi', 'Telugu'];

export default function SubmitCase() {
  const navigate = useNavigate();
  const fileRef = useRef();
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (f) => {
    if (!f) return;
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(f.type)) {
      toast.error('Only PDF, JPG, or PNG files are accepted.');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error('File too large. Max 10 MB.');
      return;
    }
    setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file && !description.trim()) {
      toast.error('Upload a document or describe your situation.');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      if (file) formData.append('document', file);
      if (description) formData.append('description', description);
      formData.append('language', language);

      const res = await api.post('/cases', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Analysis complete!');
      navigate(`/case/${res.data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display font-700 text-3xl text-neutral-900 mb-2">Analyse a document</h1>
        <p className="text-neutral-500">
          Upload a legal document or describe your situation. The AI will explain your rights in plain language.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File upload */}
        <div className="card p-0 overflow-hidden">
          <div className="px-6 pt-5 pb-4 border-b border-neutral-100">
            <h2 className="font-display font-600 text-neutral-900 flex items-center gap-2">
              <Upload size={18} className="text-primary-500" />
              Upload Document
              <span className="text-xs font-normal text-neutral-400 ml-1">(optional)</span>
            </h2>
            <p className="text-sm text-neutral-400 mt-0.5">PDF, JPG, or PNG — max 10 MB</p>
          </div>

          <div className="p-5">
            {!file ? (
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  dragOver
                    ? 'border-primary-400 bg-primary-50'
                    : 'border-neutral-200 hover:border-primary-300 hover:bg-neutral-50'
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current.click()}
              >
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Upload size={22} className="text-primary-500" />
                </div>
                <p className="text-sm font-medium text-neutral-700">Drop file here or click to browse</p>
                <p className="text-xs text-neutral-400 mt-1">Rent agreements, notices, employment letters</p>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 bg-primary-50 rounded-xl border border-primary-100">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText size={18} className="text-primary-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-900 truncate">{file.name}</p>
                  <p className="text-xs text-neutral-400">{(file.size / 1024).toFixed(0)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="text-neutral-400 hover:text-accent-500 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={e => handleFile(e.target.files[0])}
            />
          </div>
        </div>

        {/* Description */}
        <div className="card">
          <h2 className="font-display font-600 text-neutral-900 flex items-center gap-2 mb-4">
            <FileText size={18} className="text-primary-500" />
            Describe Your Situation
            <span className="text-xs font-normal text-neutral-400">(optional)</span>
          </h2>
          <textarea
            className="input-field resize-none"
            rows={5}
            placeholder="e.g. My landlord has sent me an eviction notice but I've paid my rent on time. The notice says I have 7 days to vacate…"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
          <p className="text-xs text-neutral-400 mt-2">You can combine a file upload with a written description for more context.</p>
        </div>

        {/* Language */}
        <div className="card">
          <h2 className="font-display font-600 text-neutral-900 flex items-center gap-2 mb-4">
            <Globe size={18} className="text-primary-500" />
            Explanation Language
          </h2>
          <div className="flex gap-3">
            {LANGUAGES.map(lang => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  language === lang
                    ? 'border-primary-400 bg-primary-50 text-primary-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:border-primary-300 hover:bg-neutral-50'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full justify-center py-3.5 text-base"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Analysing with AI…
            </>
          ) : (
            'Analyse my document'
          )}
        </button>

        <p className="text-xs text-center text-neutral-400">
          AI analysis may take 15–30 seconds. Uploaded files are stored securely.
        </p>
      </form>
    </div>
  );
}
