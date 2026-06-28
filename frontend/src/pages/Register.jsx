import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Scale, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const RESEND_SECONDS = 60;

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'upper', label: 'One uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lower', label: 'One lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: 'One number', test: (pw) => /\d/.test(pw) },
  { key: 'symbol', label: 'One symbol (!@#$%^&*...)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function Register() {
  const { register, sendVerificationCode, resendVerificationCode, verifyEmailCode } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    dob: '',
    password: '',
    confirmPassword: '',
  });

  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);

  // Email verification state
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const timerRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const startResendTimer = () => {
    setResendTimer(RESEND_SECONDS);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleEmailChange = (e) => {
    setForm({ ...form, email: e.target.value });
    if (emailVerified || codeSent) {
      setEmailVerified(false);
      setCodeSent(false);
      setOtp('');
      setResendTimer(0);
      clearInterval(timerRef.current);
    }
  };

  const handleValidateEmail = async () => {
    if (!form.email) return toast.error('Please enter your email address.');
    setSendingCode(true);
    try {
      await sendVerificationCode(form.email);
      toast.success('Verification code sent to your email.');
      setCodeSent(true);
      startResendTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send verification code.');
    } finally {
      setSendingCode(false);
    }
  };

  const handleResendCode = async () => {
    setSendingCode(true);
    try {
      await resendVerificationCode(form.email);
      toast.success('Verification code resent.');
      startResendTimer();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend code.');
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) return toast.error('Please enter the verification code.');
    setVerifying(true);
    try {
      await verifyEmailCode(form.email, otp);
      toast.success('Email verified successfully!');
      setEmailVerified(true);
      clearInterval(timerRef.current);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired code.');
    } finally {
      setVerifying(false);
    }
  };

  const passwordChecks = PASSWORD_RULES.map((rule) => ({
    ...rule,
    valid: rule.test(form.password),
  }));
  const isPasswordValid = passwordChecks.every((c) => c.valid);
  const passwordsMatch = form.password && form.confirmPassword && form.password === form.confirmPassword;
  const showPasswordMismatch = form.confirmPassword.length > 0 && !passwordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!emailVerified) {
      return toast.error('Please verify your email before continuing.');
    }
    if (!isPasswordValid) {
      return toast.error('Password does not meet the required constraints.');
    }
    if (!passwordsMatch) {
      return toast.error('Passwords do not match.');
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        dob: form.dob,
        password: form.password,
        confirmPassword: form.confirmPassword,
        emailVerified,
      });
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-br from-primary-50 via-white to-neutral-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-500 rounded-xl mb-3">
            <Scale size={22} className="text-white" />
          </div>
          <h1 className="font-display font-700 text-2xl text-neutral-900">Create your account</h1>
          <p className="text-neutral-500 text-sm mt-1">Free to use. No credit card needed.</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Full name</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="Priya Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Date of birth</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.dob}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
              />
            </div>

            {/* Email + validate */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  disabled={emailVerified}
                  className="input-field flex-1 disabled:bg-neutral-50 disabled:text-neutral-500"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleEmailChange}
                />
                {emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-3 rounded-lg bg-green-50 text-green-700 text-sm font-medium whitespace-nowrap">
                    <CheckCircle2 size={16} /> Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleValidateEmail}
                    disabled={sendingCode || !form.email}
                    className="btn-secondary whitespace-nowrap px-4 disabled:opacity-50"
                  >
                    {sendingCode ? 'Sending…' : 'Validate Email'}
                  </button>
                )}
              </div>
            </div>

            {/* OTP field + resend, shown once code is sent and not yet verified */}
            {codeSent && !emailVerified && (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                  Enter verification code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="input-field flex-1"
                    placeholder="6-digit code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={verifying || !otp}
                    className="btn-primary whitespace-nowrap px-4 disabled:opacity-50"
                  >
                    {verifying ? 'Checking…' : 'Verify'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resendTimer > 0 || sendingCode}
                    className="btn-secondary whitespace-nowrap px-4 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Resend code'}
                  </button>
                </div>
                <p className="text-xs text-neutral-400 mt-1.5">
                  We sent a code to {form.email}. It expires in 10 minutes.
                </p>
              </div>
            )}

            {/* Password fields only after email verification */}
            {emailVerified && (
              <>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      className="input-field pr-11"
                      placeholder="Create a strong password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {form.password.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {passwordChecks.map((rule) => (
                        <li
                          key={rule.key}
                          className={`flex items-center gap-1.5 text-xs ${
                            rule.valid ? 'text-green-600' : 'text-neutral-400'
                          }`}
                        >
                          {rule.valid ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                          {rule.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      className="input-field pr-11"
                      placeholder="Re-enter your password"
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw(!showConfirmPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {showPasswordMismatch && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1.5">
                      <XCircle size={14} /> Passwords do not match
                    </p>
                  )}
                  {passwordsMatch && (
                    <p className="mt-1.5 text-xs text-green-600 flex items-center gap-1.5">
                      <CheckCircle2 size={14} /> Passwords match
                    </p>
                  )}
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading || !emailVerified || !isPasswordValid || !passwordsMatch}
              className="btn-primary w-full justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
