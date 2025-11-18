import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { setToken, setUser, AuthUser } from '../lib/auth';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nav = useNavigate();
  const [params] = useSearchParams();
  const defaultMode = (params.get('role') === 'admin' ? 'admin' : 'user') as 'user'|'admin';
  const [mode, setMode] = useState<'user'|'admin'>(defaultMode);
  const [notVerified, setNotVerified] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await api.get('/health');
        setDemo(!!r.data?.demo);
      } catch {}
    })();
    // Fallback: allow ?demo=1 to force showing the hint
    if (params.get('demo') === '1') setDemo(true);
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user } = res.data as { token: string; user: AuthUser };
      setToken(token);
      setUser(user);
      // If admin mode chosen but not admin, show error
      if (mode === 'admin' && user.role !== 'admin') {
        setError('This account is not an admin.');
        return;
      }
      nav(mode === 'admin' ? '/admin' : '/');
    } catch (e: any) {
      const err = e?.response?.data?.error || 'Login failed';
      setError(err);
      if (err === 'not_verified') {
        setNotVerified(true);
        setCooldown(30);
      }
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    try {
      setError(null);
      setCooldown(30);
      await api.post('/auth/resend', { email });
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Resend failed');
    }
  }

  // simple cooldown timer
  if (cooldown > 0) {
    setTimeout(() => setCooldown(cooldown - 1), 1000);
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-semibold mb-6">Sign in</h1>
      {demo && mode==='admin' && (
        <div className="mb-4 border rounded p-3 bg-sky-50 text-sky-900 text-sm">
          <p className="mb-1 font-medium">Demo Mode is ON</p>
          <p>Use <b>demo1@example.com</b> / <b>pass123</b> to sign in as Admin.</p>
        </div>
      )}
      {error && <div className="mb-4 text-sm text-red-600">{String(error)}</div>}
      {notVerified && (
        <div className="mb-4 border rounded p-3 bg-amber-50 text-amber-900 text-sm">
          <p className="mb-2">Your email is not verified. Please enter the OTP sent to your inbox.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => nav(`/signup?email=${encodeURIComponent(email)}&verify=1`)} className="px-3 py-1.5 rounded bg-primary text-white">Verify now</button>
            <button type="button" onClick={resendOtp} disabled={cooldown>0} className="px-3 py-1.5 rounded border disabled:opacity-50">{cooldown>0 ? `Resend in ${cooldown}s` : 'Resend OTP'}</button>
          </div>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center gap-4 text-sm">
          <span className="text-slate-600">Sign in as</span>
          <label className="inline-flex items-center gap-1">
            <input type="radio" name="mode" value="user" checked={mode==='user'} onChange={()=>setMode('user')} />
            <span>User</span>
          </label>
          <label className="inline-flex items-center gap-1">
            <input type="radio" name="mode" value="admin" checked={mode==='admin'} onChange={()=>setMode('admin')} />
            <span>Admin</span>
          </label>
        </div>
        <div>
          <label className="block text-sm mb-1">Email</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="w-full h-11 border rounded px-3"/>
        </div>
        <div>
          <label className="block text-sm mb-1">Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required className="w-full h-11 border rounded px-3"/>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-primary text-white h-11 rounded hover:opacity-95 disabled:opacity-50">{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="mt-4 text-sm">No account? <Link to="/signup" className="underline">Sign up</Link></p>
    </div>
  );
}
