import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { setToken, setUser, AuthUser } from '../lib/auth';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';

export default function SignUp() {
  const [params] = useSearchParams();
  const nav = useNavigate();

  // Steps: contact -> otp -> details
  const [step, setStep] = useState<'contact'|'otp'|'details'>('contact');

  // Contact
  const [email, setEmail] = useState(params.get('email') || '');
  const [phone, setPhone] = useState('');

  // OTP
  const [otp, setOtp] = useState<string>('');
  const [cooldown, setCooldown] = useState<number>(0);
  const otpRefs = Array.from({ length: 6 }).map(() => useRef<HTMLInputElement | null>(null));

  // Details
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [tempToken, setTempToken] = useState<string>('');

  // Misc
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (step === 'contact') {
        if (!email && !phone) throw new Error('Please enter email or mobile number');
        await api.post('/auth/request-otp', { email, phone });
        setCooldown(30);
        setStep('otp');
      } else if (step === 'details') {
        const res = await api.post('/auth/complete-signup', { tempToken, name, password });
        const { token, user } = res.data as { token: string; user: AuthUser };
        setToken(token);
        setUser(user);
        nav('/');
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Sign up failed');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (params.get('verify') && (email || phone)) {
      setStep('otp');
    }
  }, []);

  useEffect(() => {
    // auto submit when 6-digit OTP complete
    if (step === 'otp' && otp && otp.length === 6) {
      void onVerify();
    }
  }, [otp, step]);

  function onOtpChange(idx: number, val: string) {
    const v = val.replace(/\D/g, '').slice(0, 1);
    const next = otp.split('');
    next[idx] = v;
    const joined = next.join('').padEnd(6, '');
    setOtp(joined);
    if (v && idx < 5) otpRefs[idx + 1].current?.focus();
  }

  async function onVerify() {
    try {
      setLoading(true);
      setError(null);
      const res = await api.post('/auth/verify-otp', { email, phone, code: otp });
      const { tempToken } = res.data as { tempToken: string };
      setTempToken(tempToken);
      setStep('details');
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  async function onResend() {
    try {
      setError(null);
      setCooldown(30);
      await api.post('/auth/request-otp', { email, phone });
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Resend failed');
    }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-semibold mb-6">Create account</h1>
      {error && <div className="mb-4 text-sm text-red-600">{String(error)}</div>}

      {step === 'contact' && (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full h-11 border rounded px-3" placeholder="name@example.com" />
          </div>
          <div>
            <label className="block text-sm mb-1">Mobile (optional)</label>
            <input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} className="w-full h-11 border rounded px-3" placeholder="9876543210" />
          </div>
          <p className="text-xs text-slate-500">We’ll send a 6-digit OTP to your email or mobile to verify your account.</p>
          <button type="submit" disabled={loading || (!email && !phone)} className="w-full bg-primary text-white h-11 rounded hover:opacity-95 disabled:opacity-50">{loading ? 'Sending OTP…' : 'Send OTP'}</button>
        </form>
      )}

      {step === 'otp' && (
        <div className="space-y-4">
          <p className="text-slate-700">We sent a 6-digit code to <b>{email || phone}</b>. Enter it below to verify your account.</p>
          <div className="flex gap-2 justify-center">
            {otpRefs.map((ref, idx) => (
              <input
                key={idx}
                ref={ref}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                className="w-10 h-12 text-center text-lg border rounded"
                value={otp[idx] || ''}
                onChange={(e)=>onOtpChange(idx, e.target.value)}
              />
            ))}
          </div>
          <button onClick={onVerify} disabled={loading || otp.length !== 6} className="w-full bg-primary text-white h-11 rounded hover:opacity-95 disabled:opacity-50">{loading ? 'Verifying…' : 'Verify'}</button>
          <button onClick={onResend} disabled={cooldown>0} className="w-full border rounded h-11 disabled:opacity-50">{cooldown>0 ? `Resend in ${cooldown}s` : 'Resend code'}</button>
        </div>
      )}

      {step === 'details' && (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Full name</label>
            <input value={name} onChange={e=>setName(e.target.value)} required className="w-full h-11 border rounded px-3"/>
          </div>
          <div>
            <label className="block text-sm mb-1">Set password</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required className="w-full h-11 border rounded px-3"/>
          </div>
          <button type="submit" disabled={loading} className="w-full bg-primary text-white h-11 rounded hover:opacity-95 disabled:opacity-50">{loading ? 'Creating…' : 'Create account'}</button>
        </form>
      )}

      <p className="mt-4 text-sm">Already have an account? <Link to="/signin" className="underline">Sign in</Link></p>
    </div>
  );
}
