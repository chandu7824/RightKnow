import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Scale, Eye, EyeOff, CheckCircle2, XCircle, Building2, Info } from 'lucide-react';
import toast from 'react-hot-toast';

const RESEND_SECONDS = 60;

const SPECIALISATION_OPTIONS = [
  'Criminal Law',
  'Family Law',
  'Consumer Protection',
  'Labour Law',
  'Tenant Rights',
  'Property Law',
  'Human Rights',
  'Cyber Law',
  'Immigration Law',
  'Domestic Violence',
  'Child Rights',
  'Women Rights',
  'RTI / Public Interest',
  'Environmental Law',
];

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'upper', label: 'One uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lower', label: 'One lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: 'One number', test: (pw) => /\d/.test(pw) },
  { key: 'symbol', label: 'One symbol (!@#$%^&*...)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function RegisterLegalAid() {
  const { registerLegalAid, sendVerificationCode, resendVerificationCode, verifyEmailCode } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    organisationName: '',
    address: '',
    pincode: '',
    phone: '',
    description: '',
    specialisations: [],
  });

  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => () => clearInterval(timerRef.current), []);

  const startResendTimer = () => {
    setResendTimer(RESEND_SECONDS);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer(prev => { if (prev <= 1) { clearInterval(timerRef.current); return 0; } return prev - 1; });
    }, 1000);
  };

  const handleEmailChange = (e) => {
    setForm({ ...form, email: e.target.value });
    if (emailVerified || codeSent) {
      setEmailVerified(false); setCodeSent(false); setOtp('');
      setResendTimer(0); clearInterval(timerRef.current);
    }
  };

  const handleValidateEmail = async () => {
    if (!form.email) return toast.error('Please enter your email address.');
    setSendingCode(true);
    try {
      await sendVerificationCode(form.email);
      toast.success('Verification code sent to your email.');
      setCodeSent(true); startResendTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send verification code.');
    } finally { setSendingCode(false); }
  };

  const handleResendCode = async () => {
    setSendingCode(true);
    try {
      await resendVerificationCode(form.email);
      toast.success('Code resent.'); startResendTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend.');
    } finally { setSendingCode(false); }
  };

  const handleVerifyOtp = async () => {
    if (!otp) return toast.error('Enter the verification code.');
    setVerifying(true);
    try {
      await verifyEmailCode(form.email, otp);
      toast.success('Email verified!'); setEmailVerified(true); clearInterval(timerRef.current);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired code.');
    } finally { setVerifying(false); }
  };

  const toggleSpecialisation = (s) => {
    setForm(prev => ({
      ...prev,
      specialisations: prev.specialisations.includes(s)
        ? prev.specialisations.filter(x => x !== s)
        : [...prev.specialisations, s],
    }));
  };

  const passwordChecks = PASSWORD_RULES.map(r => ({ ...r, valid: r.test(form.password) }));
  const isPasswordValid = passwordChecks.every(c => c.valid);
  const passwordsMatch = form.password && form.confirmPassword && form.password === form.confirmPassword;
  const showMismatch = form.confirmPassword.length > 0 && !passwordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emailVerified) return toast.error('Please verify your email first.');
    if (!isPasswordValid) return toast.error('Password does not meet requirements.');
    if (!passwordsMatch) return toast.error('Passwords do not match.');
    if (!/^\d{6}$/.test(form.pincode)) return toast.error('Enter a valid 6-digit pincode.');
    if (!form.specialisations.length) return toast.error('Select at least one specialisation.');

    setLoading(true);
    try {
      await registerLegalAid({ ...form, emailVerified });
      toast.success('Registration submitted! Your profile is under admin review.');
      navigate('/legalaid/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="min-h-[calc(100vh-4rem)] px-4 py-12 bg-gradient-to-br from-primary-50 via-white to-neutral-50">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-500 rounded-xl mb-3">
            <Building2 size={22} className="text-white" />
          </div>
          <h1 className="font-display font-700 text-2xl text-neutral-900">Register as Legal Aid / NGO</h1>
          <p className="text-neutral-500 text-sm mt-1">Join the platform and help citizens find legal support.</p>
        </div>

        {/* Info banner */}
        <div className="flex gap-3 p-4 bg-primary-50 border border-primary-100 rounded-xl mb-6">
          <Info size={18} className="text-primary-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-primary-700">
            After registration, your profile will be reviewed by our admin team. Once approved, your organisation will appear in search results for users in your area.
          </p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ── Contact Person ── */}
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">Contact Person</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Full name</label>
                  <input type="text" required className="input-field" placeholder="Your full name"
                    value={form.name} onChange={set('name')} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Phone number</label>
                  <input type="tel" required className="input-field" placeholder="10-digit mobile number"
                    value={form.phone} onChange={set('phone')} />
                </div>
              </div>
            </div>

            {/* ── Email + OTP ── */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email address</label>
              <div className="flex gap-2">
                <input type="email" required disabled={emailVerified}
                  className="input-field flex-1 disabled:bg-neutral-50 disabled:text-neutral-500"
                  placeholder="org@example.com" value={form.email} onChange={handleEmailChange} />
                {emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-3 rounded-lg bg-green-50 text-green-700 text-sm font-medium whitespace-nowrap">
                    <CheckCircle2 size={16} /> Verified
                  </span>
                ) : (
                  <button type="button" onClick={handleValidateEmail} disabled={sendingCode || !form.email}
                    className="btn-secondary whitespace-nowrap px-4 disabled:opacity-50">
                    {sendingCode ? 'Sending…' : 'Validate Email'}
                  </button>
                )}
              </div>
            </div>

            {codeSent && !emailVerified && (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Verification code</label>
                <div className="flex gap-2">
                  <input type="text" inputMode="numeric" maxLength={6} className="input-field flex-1"
                    placeholder="6-digit code" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} />
                  <button type="button" onClick={handleVerifyOtp} disabled={verifying || !otp}
                    className="btn-primary whitespace-nowrap px-4 disabled:opacity-50">
                    {verifying ? 'Checking…' : 'Verify'}
                  </button>
                  <button type="button" onClick={handleResendCode} disabled={resendTimer > 0 || sendingCode}
                    className="btn-secondary whitespace-nowrap px-4 disabled:opacity-50">
                    {resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Resend'}
                  </button>
                </div>
                <p className="text-xs text-neutral-400 mt-1.5">Code sent to {form.email}. Expires in 10 minutes.</p>
              </div>
            )}

            {/* ── Password ── */}
            {emailVerified && (
              <>
                <div className="border-t border-neutral-100 pt-5">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">Set Password</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">Password</label>
                      <div className="relative">
                        <input type={showPw ? 'text' : 'password'} required className="input-field pr-11"
                          placeholder="Strong password" value={form.password} onChange={set('password')} />
                        <button type="button" onClick={() => setShowPw(!showPw)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {form.password.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {passwordChecks.map(r => (
                            <li key={r.key} className={`flex items-center gap-1.5 text-xs ${r.valid ? 'text-green-600' : 'text-neutral-400'}`}>
                              {r.valid ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {r.label}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">Confirm password</label>
                      <div className="relative">
                        <input type={showConfirmPw ? 'text' : 'password'} required className="input-field pr-11"
                          placeholder="Re-enter password" value={form.confirmPassword} onChange={set('confirmPassword')} />
                        <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                          {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {showMismatch && (
                        <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1.5"><XCircle size={13} /> Passwords do not match</p>
                      )}
                      {passwordsMatch && (
                        <p className="mt-1.5 text-xs text-green-600 flex items-center gap-1.5"><CheckCircle2 size={13} /> Passwords match</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Organisation Details ── */}
                <div className="border-t border-neutral-100 pt-5">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">Organisation Details</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">Organisation name</label>
                      <input type="text" required className="input-field" placeholder="e.g. Hyderabad Legal Aid Society"
                        value={form.organisationName} onChange={set('organisationName')} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">Full address</label>
                      <textarea rows={2} required className="input-field resize-none"
                        placeholder="Plot No., Street, Area, City"
                        value={form.address} onChange={set('address')} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1.5">Pincode</label>
                        <input type="text" required inputMode="numeric" maxLength={6} className="input-field"
                          placeholder="6-digit pincode" value={form.pincode} onChange={set('pincode')} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-1.5">About your organisation <span className="text-neutral-400 font-normal">(optional)</span></label>
                      <textarea rows={2} className="input-field resize-none"
                        placeholder="Brief description of services offered…"
                        value={form.description} onChange={set('description')} />
                    </div>
                  </div>
                </div>

                {/* ── Specialisations ── */}
                <div className="border-t border-neutral-100 pt-5">
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-1">Specialisations</h3>
                  <p className="text-xs text-neutral-400 mb-3">Select all areas your organisation handles. Users will be filtered based on these.</p>
                  <div className="flex flex-wrap gap-2">
                    {SPECIALISATION_OPTIONS.map(s => {
                      const selected = form.specialisations.includes(s);
                      return (
                        <button key={s} type="button" onClick={() => toggleSpecialisation(s)}
                          className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-150 ${
                            selected
                              ? 'bg-primary-500 text-white border-primary-500 shadow-soft'
                              : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                          }`}>
                          {selected && <CheckCircle2 size={13} className="inline mr-1 -mt-0.5" />}
                          {s}
                        </button>
                      );
                    })}
                  </div>
                  {form.specialisations.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">⚠ Select at least one specialisation to continue.</p>
                  )}
                </div>

                <button type="submit"
                  disabled={loading || !isPasswordValid || !passwordsMatch || !form.specialisations.length}
                  className="btn-primary w-full justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? 'Submitting registration…' : 'Submit for review'}
                </button>
              </>
            )}
          </form>

          <p className="text-center text-sm text-neutral-500 mt-5">
            Registering as a regular user?{' '}
            <Link to="/register" className="text-primary-600 font-semibold hover:underline">Sign up here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
