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

export default function ForgotPassword() {
  const { sendResetCode, resendResetCode, verifyResetCode, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [submitting, setSubmitting] = useState(false);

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
    setEmail(e.target.value);
    if (emailVerified || codeSent) {
      setEmailVerified(false);
      setCodeSent(false);
      setOtp('');
      setResendTimer(0);
      clearInterval(timerRef.current);
    }
  };

  const handleSendCode = async () => {
    if (!email) return toast.error('Please enter your email address.');
    setSendingCode(true);
    try {
      await sendResetCode(email);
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
      await resendResetCode(email);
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
      await verifyResetCode(email, otp);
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
    valid: rule.test(password),
  }));
  const isPasswordValid = passwordChecks.every((c) => c.valid);
  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const showPasswordMismatch = confirmPassword.length > 0 && !passwordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!emailVerified) return toast.error('Please verify your email before continuing.');
    if (!isPasswordValid) return toast.error('Password does not meet the required constraints.');
    if (!passwordsMatch) return toast.error('Passwords do not match.');

    setSubmitting(true);
    try {
      await resetPassword(email, otp, password, confirmPassword);
      toast.success('Password reset successfully! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-br from-primary-50 via-white to-neutral-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-500 rounded-xl mb-3">
            <Scale size={22} className="text-white" />
          </div>
          <h1 className="font-display font-700 text-2xl text-neutral-900">Reset your password</h1>
          <p className="text-neutral-500 text-sm mt-1">
            Verify your email, then choose a new password.
          </p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email + send code */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  disabled={emailVerified}
                  className="input-field flex-1 disabled:bg-neutral-50 disabled:text-neutral-500"
                  placeholder="you@example.com"
                  value={email}
                  onChange={handleEmailChange}
                />
                {emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-3 rounded-lg bg-green-50 text-green-700 text-sm font-medium whitespace-nowrap">
                    <CheckCircle2 size={16} /> Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendCode}
                    disabled={sendingCode || !email}
                    className="btn-secondary whitespace-nowrap px-4 disabled:opacity-50"
                  >
                    {sendingCode ? 'Sending…' : 'Send Code'}
                  </button>
                )}
              </div>
            </div>

            {/* OTP field + resend */}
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
                  We sent a code to {email}. It expires in 10 minutes.
                </p>
              </div>
            )}

            {/* New password fields, only after verification */}
            {emailVerified && (
              <>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">New password</label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      className="input-field pr-11"
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {password.length > 0 && (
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
                    Confirm new password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      required
                      className="input-field pr-11"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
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
              disabled={submitting || !emailVerified || !isPasswordValid || !passwordsMatch}
              className="btn-primary w-full justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Resetting…' : 'Reset password'}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-500 mt-5">
            Remembered your password?{' '}
            <Link to="/login" className="text-primary-600 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
