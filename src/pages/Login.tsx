import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { ArrowRight, RefreshCw, Mail, Lock } from 'lucide-react';

export const Login: React.FC = () => {
  const { sendOtp, verifyOtp, login } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'verify' | 'admin'>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (resendCountdown > 0) {
      timer = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCountdown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!email.trim()) return;

    setLoading(true);
    try {
      const res = await sendOtp(email.trim(), undefined, 'login');
      let msg = res.message || `A 6-digit passcode was sent to ${email.trim()}.`;
      if (res.notice) {
        msg = `${res.message} ${res.notice}`;
      }
      setSuccessMsg(msg);
      setStep('verify');
      setResendCountdown(60);
    } catch (err: any) {
      setError(err?.message || err?.detail || 'Account not found. Please verify email or register.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!otp || otp.length < 6) {
      setError('Please enter the complete 6-digit passcode.');
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(email, otp);
      navigate('/my-world');
    } catch (err: any) {
      setError(err?.message || err?.detail || 'Verification code failed or expired.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err: any) {
      setError(err?.message || err?.detail || 'Invalid admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0 || loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await sendOtp(email.trim(), undefined, 'login');
      let msg = `A fresh 6-digit passcode was sent to ${email.trim()}.`;
      if (res.notice) {
        msg = `${msg} ${res.notice}`;
      }
      setSuccessMsg(msg);
      setResendCountdown(60);
    } catch (err: any) {
      setError(err?.message || err?.detail || 'Failed to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 md:py-20">
      <div className="text-center mb-8">
        <div className="meta-ink mb-2">unmapped / login</div>
        <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight text-[var(--ink)]">
          log in.
        </h1>
        <p className="font-editorial italic text-xl mt-2 text-[var(--ink-soft)]">
          {step === 'request' && 'Enter your email or handle to receive a passcode.'}
          {step === 'verify' && `Passcode sent to ${email}`}
          {step === 'admin' && 'Director Console Authentication.'}
        </p>
      </div>

      {step === 'request' && (
        <form onSubmit={handleRequestOtp} className="brutal-card-static p-6 sm:p-8 bg-white border-2 border-[var(--ink)] space-y-5">
          <div>
            <label htmlFor="login-email" className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)] block mb-1.5">
              Email or Handle
            </label>
            <input
              id="login-email"
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="curator@unmapped.culture"
              className="brutal-input font-mono text-base min-h-[48px]"
              required
              data-testid="login-email"
            />
            <p className="meta mt-1">
              Passwordless log in via email security passcode.
            </p>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border-2 border-rose-600 text-rose-950 font-mono text-xs space-y-3" data-testid="login-error" role="alert">
              <div className="font-bold flex items-start gap-2">
                <span>⚠️ {error}</span>
              </div>
              <div className="pt-2.5 border-t border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                <span className="meta-ink">Don't have an account yet?</span>
                <Link
                  to={`/register?email=${encodeURIComponent(email.trim())}`}
                  className="brutal-btn acid sm !w-full sm:!w-auto justify-center font-black text-xs uppercase tracking-wider inline-flex items-center gap-1 shrink-0 text-[var(--ink)]"
                  data-testid="fallback-register-link"
                >
                  <span>Join Us & Claim Handle</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="brutal-btn accent !w-full justify-center min-h-[48px] font-black text-base uppercase tracking-wider flex items-center gap-2 disabled:opacity-50"
            data-testid="login-submit"
          >
            {loading ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Sending Code…</span>
              </>
            ) : (
              <>
                <span>Send Security Passcode</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <div className="border-t border-neutral-200 pt-4 mt-4">
            <button
              type="button"
              onClick={() => {
                setStep('admin');
                setError('');
                setEmail('');
                setPassword('');
              }}
              className="text-xs font-mono uppercase tracking-wider text-neutral-600 hover:text-[var(--ink)] underline"
            >
              Director Console →
            </button>
          </div>
        </form>
      )}

      {step === 'verify' && (
        <form onSubmit={handleVerifyOtp} className="brutal-card-static p-6 sm:p-8 bg-white border-2 border-[var(--ink)] space-y-5">
          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border-2 border-[var(--ink)] font-mono text-xs text-[var(--ink)] flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#1DB954] shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold text-emerald-900">Passcode Sent</strong>
                <p className="text-neutral-700">{successMsg}</p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="otp-input-field" className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)] block mb-1.5">
              Enter 6-Digit Passcode
            </label>
            <input
              id="otp-input-field"
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="123456"
              className="brutal-input font-mono text-2xl font-black tracking-[0.3em] text-center uppercase min-h-[54px] bg-neutral-50"
              required
              autoFocus
              data-testid="otp-input"
            />
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border-2 border-rose-600 text-rose-900 font-mono text-xs font-bold" data-testid="otp-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || otp.length < 6}
            className="brutal-btn acid !w-full justify-center min-h-[48px] font-black text-base uppercase tracking-wider disabled:opacity-50"
            data-testid="otp-verify-btn"
          >
            {loading ? 'Authenticating…' : 'Authenticate & Enter My World'}
          </button>

          <div className="pt-2 flex items-center justify-between font-mono text-xs border-t border-neutral-200">
            <button
              type="button"
              onClick={() => setStep('request')}
              className="underline font-bold hover:text-black text-[var(--ink)]"
            >
              ← Edit Email
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={resendCountdown > 0 || loading}
              className="flex items-center gap-1 underline font-bold disabled:opacity-50 text-[var(--ink)]"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span>{resendCountdown > 0 ? `Resend (${resendCountdown}s)` : 'Resend Passcode'}</span>
            </button>
          </div>
        </form>
      )}

      {step === 'admin' && (
        <form onSubmit={handleAdminLogin} className="brutal-card-static p-6 sm:p-8 bg-white border-2 border-[var(--ink)] space-y-5">
          <div className="p-3 bg-neutral-100 border border-neutral-300 font-mono text-xs text-neutral-700 flex items-center gap-2">
            <Lock className="w-4 h-4 text-black shrink-0" />
            <span>Director Key required.</span>
          </div>

          <div>
            <label htmlFor="admin-email" className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)] block mb-1.5">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@unmapped.music"
              className="brutal-input font-mono text-base min-h-[48px]"
              required
              data-testid="admin-email"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink)] block mb-1.5">
              Director Password
            </label>
            <input
              id="admin-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="brutal-input font-mono text-base min-h-[48px]"
              required
              data-testid="admin-password"
            />
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border-2 border-rose-600 text-rose-900 font-mono text-xs font-bold" data-testid="login-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="brutal-btn accent !w-full justify-center min-h-[48px] font-black text-base uppercase tracking-wider"
            data-testid="admin-submit"
          >
            {loading ? 'Authenticating…' : 'Enter Director Console'}
          </button>

          <button
            type="button"
            onClick={() => setStep('request')}
            className="text-xs font-mono uppercase tracking-wider text-neutral-600 hover:text-[var(--ink)] underline w-full text-center"
          >
            ← Back to User Login
          </button>
        </form>
      )}

      <p className="font-editorial italic mt-8 text-center text-lg">
        New to Unmapped?{' '}
        <Link to="/register" className="underline font-bold text-[var(--ink)] hover:text-[var(--hyperpop)] transition-colors" data-testid="goto-register">
          Claim a handle
        </Link>
      </p>
    </div>
  );
};

export default Login;

