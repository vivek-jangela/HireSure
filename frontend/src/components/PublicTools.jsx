import { useState } from 'react';
import { api } from '../api';
import { scoreColor } from '../utils';
import { Badge, Bar, Flags } from './common';
import Icon from './Icon';
import { useUI } from './ui';

export function VerifyTool() {
  const { run } = useUI();
  const [id, setId] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setBusy(true);
    run(async () => setRes(await api('/verify/' + encodeURIComponent(id.trim())))).finally(() => setBusy(false));
  };

  return (
    <div className="tool-card">
      <div className="tool-head">
        <div className="tile tile-brand">
          <Icon name="fingerprint" size={22} />
        </div>
        <div>
          <h3>Verify an offer</h3>
          <p className="mut">Enter the Offer ID printed on the letter. No login needed.</p>
        </div>
      </div>
      <form onSubmit={submit} className="inline-form">
        <input className="input" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. HS-2026-AB12CD" required />
        <button className="btn btn-dark" disabled={busy}>
          {busy ? 'Checking…' : 'Check'}
        </button>
      </form>
      {res &&
        (res.company ? (
          <div className="result result-ok">
            <div className="result-row">
              <Badge>{res.verification}</Badge>
              <b>{res.company}</b>
            </div>
            <div>{res.role}</div>
            <div className="mut">
              Status: {res.status} · Issued {res.issued_on}
            </div>
          </div>
        ) : (
          <div className="result result-bad">
            <Icon name="alert" size={18} /> {res.message}
          </div>
        ))}
    </div>
  );
}

export function ShieldTool() {
  const { run } = useUI();
  const [f, setF] = useState({ text: '', email: '', company: '' });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    setBusy(true);
    run(async () => setRes(await api('/scamshield', { method: 'POST', body: f }))).finally(() => setBusy(false));
  };

  const color = res ? scoreColor(res.score) : undefined;

  return (
    <div className="tool-card">
      <div className="tool-head">
        <div className="tile tile-accent">
          <Icon name="shield" size={22} />
        </div>
        <div>
          <h3>Scam Shield</h3>
          <p className="mut">Suspicious offer on WhatsApp or email? Paste it for an instant risk check.</p>
        </div>
      </div>
      <form onSubmit={submit}>
        <textarea className="input" rows={4} value={f.text} onChange={set('text')} placeholder="Paste the offer message / letter text" />
        <div className="grid-2">
          <input className="input" value={f.email} onChange={set('email')} placeholder="Sender email (optional)" />
          <input className="input" value={f.company} onChange={set('company')} placeholder="Company name (optional)" />
        </div>
        <button className="btn btn-accent" disabled={busy}>
          {busy ? 'Analyzing…' : 'Analyze'}
        </button>
      </form>
      {res && (
        <div className="result">
          <div className="score-head" style={{ color }}>
            <span className="score-num">{res.score}</span>
            <span>
              <b>{res.level}</b>
              <small>risk score out of 100</small>
            </span>
          </div>
          <Bar pct={res.score} color={color} />
          {res.reasons.length ? (
            <ul className="reasons">
              {res.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          ) : (
            <p className="mut">No red flags found in the text.</p>
          )}
          <h4>What to do</h4>
          <ul className="advice">
            {res.advice.map((a, i) => (
              <li key={i}>
                <Icon name="arrow" size={14} /> {a}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
