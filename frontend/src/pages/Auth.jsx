import { useState } from 'react';
import { api } from '../api';
import Icon from '../components/Icon';
import { Logo } from '../components/common';
import { useUI } from '../components/ui';

const DEMOS = [
  { icon: 'user', label: 'Candidate', email: 'priya@hiresure.local' },
  { icon: 'briefcase', label: 'HR', email: 'riya@infyra.com' },
  { icon: 'building', label: 'Company', email: 'hr@technova.com' },
  { icon: 'shieldcheck', label: 'Admin', email: 'admin@hiresure.local', pw: 'Admin@123' },
];

const ROLES = [
  { v: 'candidate', icon: 'user', label: 'Candidate' },
  { v: 'hr', icon: 'briefcase', label: 'HR' },
  { v: 'company', icon: 'building', label: 'Company' },
];

function strength(v) {
  let s = 0;
  if (v.length >= 8) s++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v)) s++;
  return s;
}

function Password({ value, onChange, placeholder, autoComplete, name }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input className="input" name={name} type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} required />
      <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
        <Icon name={show ? 'eyeoff' : 'eye'} size={18} />
      </button>
    </div>
  );
}

export default function Auth({ mode, setMode, onSuccess, onBack }) {
  const { run } = useUI();
  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="container">
          <nav className="auth-nav">
            <Logo light onClick={onBack} />
            <button className="btn btn-outline-light btn-sm" onClick={onBack}>← Back to home</button>
          </nav>
          <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <div className="crumbs">
            <a href="/" onClick={(e) => { e.preventDefault(); onBack(); }}>Home</a>
            <Icon name="arrow" size={13} />
            <span>{mode === 'login' ? 'Login' : 'Sign up'}</span>
          </div>
        </div>
      </div>

      <div className="container auth-body">
        <div className="auth-card">
          <div className="seg">
            <button className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Login</button>
            <button className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>Create account</button>
          </div>
          {mode === 'login' ? <LoginForm onSuccess={onSuccess} run={run} /> : <SignupForm onSuccess={onSuccess} />}
        </div>
      </div>
    </div>
  );
}

function LoginForm({ onSuccess }) {
  const { run } = useUI();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    api('/login', { method: 'POST', body: f })
      .then(onSuccess)
      .catch((x) => { setErr(x.message); setBusy(false); });
  };
  const demo = (email, pw = 'Demo@123') =>
    run(async () => onSuccess(await api('/login', { method: 'POST', body: { email, password: pw } })));

  return (
    <form onSubmit={submit}>
      <div className="field">
        <label className="label">Email</label>
        <input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@company.com" required autoComplete="username" />
      </div>
      <div className="field">
        <label className="label">Password</label>
        <Password value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Your password" autoComplete="current-password" />
      </div>
      {err && <div className="notice notice-bad">{err}</div>}
      <button className="btn btn-dark btn-block btn-lg" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>

      <div className="demo">
        <div className="demo-title"><span>or try a demo account</span></div>
        <p className="mut center-text">Ready-made accounts with data pre-loaded.</p>
        <div className="demo-grid">
          {DEMOS.map((d) => (
            <button type="button" key={d.label} className="demo-btn" onClick={() => demo(d.email, d.pw)}>
              <Icon name={d.icon} size={20} />
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}

function SignupForm({ onSuccess }) {
  const [f, setF] = useState({ role: 'candidate', name: '', email: '', company: '', domain: '', password: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const s = strength(f.password);

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    const bad =
      f.password.length < 8 ? 'Password must be at least 8 characters'
      : f.password !== f.confirm ? 'Passwords do not match'
      : f.role !== 'candidate' && !f.company ? 'Company name is required'
      : f.role === 'company' && !f.domain ? 'Company email domain is required'
      : '';
    if (bad) return setErr(bad);
    setBusy(true);
    api('/signup', { method: 'POST', body: f })
      .then(onSuccess)
      .catch((x) => { setErr(x.message); setBusy(false); });
  };

  return (
    <form onSubmit={submit}>
      <label className="label">I am a…</label>
      <div className="roles">
        {ROLES.map((r) => (
          <label key={r.v} className={'role-card' + (f.role === r.v ? ' on' : '')}>
            <input type="radio" name="role" value={r.v} checked={f.role === r.v} onChange={set('role')} />
            <Icon name={r.icon} size={22} />
            {r.label}
          </label>
        ))}
      </div>
      <div className="field">
        <label className="label">Full name</label>
        <input className="input" value={f.name} onChange={set('name')} placeholder="Your full name" required />
      </div>
      <div className="field">
        <label className="label">Email</label>
        <input className="input" type="email" value={f.email} onChange={set('email')} placeholder={f.role === 'candidate' ? 'you@email.com' : 'Work email'} required autoComplete="username" />
      </div>
      {f.role !== 'candidate' && (
        <>
          <div className="field">
            <label className="label">Company name</label>
            <input className="input" value={f.company} onChange={set('company')} placeholder="Company name" />
          </div>
          {f.role === 'company' && (
            <div className="field">
              <label className="label">Company email domain</label>
              <input className="input" value={f.domain} onChange={set('domain')} placeholder="e.g. technova.com" />
            </div>
          )}
          <div className="notice notice-info">
            Organizations are verified by an admin before they can issue or verify offers. HR using a matching verified-company
            email domain are approved instantly.
          </div>
        </>
      )}
      <div className="field">
        <label className="label">Password</label>
        <Password value={f.password} onChange={set('password')} placeholder="Min 8 characters" autoComplete="new-password" />
        <div className="meter"><i style={{ width: s * 25 + '%', background: s < 3 ? 'var(--bad)' : s === 3 ? 'var(--warn)' : 'var(--ok)' }} /></div>
      </div>
      <div className="field">
        <label className="label">Confirm password</label>
        <Password value={f.confirm} onChange={set('confirm')} placeholder="Repeat password" autoComplete="new-password" />
      </div>
      {err && <div className="notice notice-bad">{err}</div>}
      <button className="btn btn-accent btn-block btn-lg" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
    </form>
  );
}
