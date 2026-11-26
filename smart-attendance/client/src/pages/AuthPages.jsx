import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import toast from 'react-hot-toast';
import { auth } from '../lib/firebase';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../lib/appName';

const friendly = (e) => {
  const c = e.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Incorrect email or password';
  if (c.includes('email-already-in-use')) return 'An account with this email already exists';
  if (c.includes('weak-password')) return 'Password must be at least 6 characters';
  if (c.includes('too-many-requests')) return 'Too many attempts. Try again later';
  return e.message || 'Something went wrong';
};

function Shell({ title, subtitle, children, footer }) {
  const { notice } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-4">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-indigo-700">{APP_NAME}</h1>
        <h2 className="mt-4 text-lg font-semibold">{title}</h2>
        <p className="mb-5 text-sm text-slate-500">{subtitle}</p>
        {notice && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{notice}</p>}
        {children}
        <div className="mt-5 text-center text-sm text-slate-500">{footer}</div>
      </div>
    </div>
  );
}

export function Login() {
  const { profile, refresh, setNotice } = useAuth();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  if (profile) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      await signInWithEmailAndPassword(auth, f.email, f.password);
      const u = await refresh();
      if (!u) toast.error('Could not load your profile');
    } catch (err) { toast.error(friendly(err)); }
    setBusy(false);
  };
  return (
    <Shell title="Welcome back" subtitle="Log in to manage your classes."
      footer={<>No account? <Link className="font-semibold text-indigo-600" to="/register">Register</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><label className="label">Password</label><input className="input" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <div className="text-right"><Link className="text-sm text-indigo-600" to="/forgot-password">Forgot password?</Link></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
      </form>
    </Shell>
  );
}

export function Register() {
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await createUserWithEmailAndPassword(auth, f.email, f.password);
      await api('/auth/register', { method: 'POST', body: { name: f.name } }); // role is assigned server-side
      await refresh();
      nav('/');
    } catch (err) { toast.error(err.status ? err.message : friendly(err)); }
    setBusy(false);
  };
  return (
    <Shell title="Create your account" subtitle="Register as a Class Representative."
      footer={<>Already registered? <Link className="font-semibold text-indigo-600" to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Full name</label><input className="input" required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><label className="label">Password</label><input className="input" type="password" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    try { await sendPasswordResetEmail(auth, email); } catch { /* do not reveal whether the email exists */ }
    setSent(true);
  };
  return (
    <Shell title="Reset password" subtitle="We'll email you a reset link." footer={<Link className="font-semibold text-indigo-600" to="/login">Back to login</Link>}>
      {sent ? <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">If an account exists for that email, a reset link is on its way.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">Email</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button className="btn-primary w-full">Send reset link</button>
        </form>
      )}
    </Shell>
  );
}
