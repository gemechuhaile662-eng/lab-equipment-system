import { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      await login(email.trim(), password);
      nav('/dashboard', { replace: true });
    } catch (e) {
      setErr(e.response?.data?.message || 'Invalid email or password');
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 font-sans bg-surface">
      <div className="hidden lg:flex flex-col justify-between bg-primary text-white p-12 relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-4xl font-extrabold tracking-tight mb-4 text-white">
            JU Lab Inventory
          </h1>
          <p className="text-white/80 max-w-sm text-lg leading-relaxed">
            The official management system for Jimma University laboratories.
          </p>
        </div>
        <div className="relative z-10 text-xs text-white/50">
          © {new Date().getFullYear()} Jimma University.
        </div>
      </div>

      <div className="flex items-center justify-center p-6 relative">
        <form onSubmit={submit} className="w-full max-w-md space-y-6 bg-white p-8 rounded-2xl shadow-xl border border-ink/10">
          <div className="text-center lg:text-left">
            <h2 className="text-2xl font-bold text-ink">Welcome Back</h2>
            <p className="text-sm text-ink/60 mt-1">Sign in to access your dashboard.</p>
          </div>

          {err && (
            <div className="rounded-lg bg-primary/10 border border-primary/20 px-4 py-3 text-sm text-primary font-semibold">
              {err}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-ink block mb-1.5">Email Address</label>
              <input
                className="w-full rounded-lg border border-ink/20 px-4 py-2.5 text-sm text-ink outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10"
                type="email" required autoFocus
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@lab.local"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-ink block mb-1.5">Password</label>
              <input
                className="w-full rounded-lg border border-ink/20 px-4 py-2.5 text-sm text-ink outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10"
                type="password" required
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              />
            </div>
          </div>

          <button
            className="w-full flex items-center justify-center gap-2 bg-primary text-white font-semibold rounded-lg px-4 py-2.5 transition-all hover:bg-primary/90 hover:shadow-lg disabled:opacity-70"
            disabled={busy}
          >
            {busy ? 'Signing in...' : 'Sign In'}
          </button>

          <div className="text-center">
            <Link to="/" className="text-sm text-primary hover:underline font-medium">← Back to Home</Link>
          </div>
        </form>
      </div>
    </div>
  );
}