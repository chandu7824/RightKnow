import { Link } from 'react-router-dom';
import { Scale, Upload, Brain, MapPin, Shield, ChevronRight, FileText, Zap, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: Upload,
    title: 'Upload Any Document',
    desc: 'Rent agreements, employment letters, legal notices — upload as PDF or image. Our OCR engine extracts the text automatically.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Brain,
    title: 'AI Explains Your Rights',
    desc: 'Gemini AI breaks down every clause in plain language so you know exactly what the document says and what you\'re entitled to.',
    color: 'bg-primary-50 text-primary-600',
  },
  {
    icon: Zap,
    title: 'Urgency Detection',
    desc: 'Court dates, eviction deadlines, response windows — the system flags time-sensitive items and tells you what to do first.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: MapPin,
    title: 'Find Legal Aid Near You',
    desc: 'Pincode-based matching connects you to the nearest free legal aid centres filtered by your issue category.',
    color: 'bg-sage-50 text-sage-500',
  },
  {
    icon: Globe,
    title: 'Hindi, Telugu & English',
    desc: 'Explanations available in English, Hindi, and Telugu so you can understand your rights in the language you\'re most comfortable with.',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    icon: FileText,
    title: 'Case History',
    desc: 'Every case is saved to your account. Revisit, share a summary link, or download a formatted report to show a lawyer.',
    color: 'bg-pink-50 text-pink-600',
  },
];

const categories = ['Tenant Rights', 'Consumer Protection', 'Labour Law', 'Criminal', 'Family Law'];

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-blue-50 pt-20 pb-28">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100 rounded-full opacity-30 blur-3xl translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-sage-100 rounded-full opacity-40 blur-3xl -translate-x-1/3 translate-y-1/3" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-semibold mb-6">
            <Shield size={13} />
            Free Legal Rights Platform for India
          </div>

          <h1 className="font-display font-800 text-5xl sm:text-6xl text-neutral-900 leading-tight mb-5">
            Know Your Rights.<br />
            <span className="text-primary-500">In Plain Language.</span>
          </h1>
          <p className="text-neutral-500 text-lg sm:text-xl max-w-2xl mx-auto mb-8 leading-relaxed">
            Upload a legal notice or describe your situation. RightKnow uses AI to explain exactly what it means, how urgent it is, and who can help you — in under two minutes.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {user ? (
              <Link to="/submit" className="btn-primary text-base px-7 py-3">
                Analyse a Document
                <ChevronRight size={18} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary text-base px-7 py-3">
                  Get started free
                  <ChevronRight size={18} />
                </Link>
                <Link to="/login" className="btn-secondary text-base px-7 py-3">
                  Sign in
                </Link>
              </>
            )}
          </div>

          {/* Categories pill row */}
          <div className="flex flex-wrap gap-2 justify-center mt-10">
            {categories.map(c => (
              <span key={c} className="px-3 py-1 bg-white border border-neutral-200 rounded-full text-xs font-medium text-neutral-600 shadow-soft">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <div className="text-center mb-14">
          <h2 className="font-display font-700 text-3xl sm:text-4xl text-neutral-900 mb-3">
            Everything you need to understand your rights
          </h2>
          <p className="text-neutral-500 text-lg max-w-xl mx-auto">
            Built for citizens who deserve clear answers, not confusing legalese.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="card hover:shadow-soft transition-shadow duration-200 group">
              <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-4`}>
                <Icon size={20} />
              </div>
              <h3 className="font-display font-600 text-neutral-900 mb-2">{title}</h3>
              <p className="text-neutral-500 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA banner */}
      <section className="bg-primary-500 py-16 mx-4 sm:mx-6 mb-16 rounded-xl3">
        <div className="max-w-3xl mx-auto text-center px-4">
          <Scale size={40} className="text-primary-200 mx-auto mb-4" />
          <h2 className="font-display font-700 text-3xl text-white mb-3">
            Your rights matter. We'll help you understand them.
          </h2>
          <p className="text-primary-200 mb-7 text-lg">
            No lawyer fees. No complicated forms. Just clear answers.
          </p>
          {!user && (
            <Link to="/register" className="inline-flex items-center gap-2 px-7 py-3 bg-white text-primary-600 font-semibold rounded-xl hover:bg-primary-50 transition-colors shadow-card">
              Create your free account
              <ChevronRight size={18} />
            </Link>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-100 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-neutral-400">
          <div className="flex items-center gap-2">
            <Scale size={14} className="text-primary-500" />
            <span className="font-display font-600 text-neutral-600">RightKnow</span>
            <span>· MCA Final Year Capstone · Sri Venkateswara University</span>
          </div>
          <span>Legal information only. Not a substitute for professional legal advice.</span>
        </div>
      </footer>
    </div>
  );
}
