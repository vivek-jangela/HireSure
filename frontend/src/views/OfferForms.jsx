import { useState } from 'react';
import { api } from '../api';
import { useDash } from '../DashContext';
import { useUI } from '../components/ui';
import { Card, Field } from '../components/common';

function useSubmit(path, onOk) {
  const { run } = useUI();
  const [busy, setBusy] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    run(async () => onOk(await api(path, { method: 'POST', body: new FormData(form) }))).finally(() => setBusy(false));
  };
  return { submit, busy };
}

export function Upload() {
  const { go } = useDash();
  const { notify } = useUI();
  const { submit, busy } = useSubmit('/offers/upload', (r) => {
    notify(r.message);
    go('offers');
  });
  return (
    <Card className="form-card">
      <form onSubmit={submit}>
        <div className="grid-2">
          <Field label="Company"><input className="input" name="company" placeholder="Company" required /></Field>
          <Field label="Role"><input className="input" name="role" placeholder="Role" required /></Field>
        </div>
        <div className="grid-3">
          <Field label="Total CTC (₹/yr)"><input className="input" name="ctc" type="number" placeholder="e.g. 800000" required /></Field>
          <Field label="Fixed"><input className="input" name="fixed" type="number" placeholder="Fixed" /></Field>
          <Field label="Variable"><input className="input" name="variable" type="number" placeholder="Variable" /></Field>
        </div>
        <Field label="Offer letter" hint="PDF, PNG, JPG or TXT, up to 5 MB.">
          <input className="input file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" required />
        </Field>
        <button className="btn btn-dark" disabled={busy}>{busy ? 'Submitting…' : 'Submit for verification'}</button>
        <p className="mut note">
          The file is hashed (SHA-256) to detect duplicates & reused letters. If the company already issued this offer to your
          email, it is auto-verified.
        </p>
      </form>
    </Card>
  );
}

export function Issue() {
  const { go } = useDash();
  const { notify } = useUI();
  const { submit, busy } = useSubmit('/offers/issue', (r) => {
    notify('Issued ' + r.offer_id);
    go('offers');
  });
  return (
    <Card className="form-card">
      <form onSubmit={submit}>
        <div className="grid-2">
          <Field label="Candidate email"><input className="input" name="candidateEmail" type="email" placeholder="Registered or not" required /></Field>
          <Field label="Role"><input className="input" name="role" placeholder="Role" required /></Field>
        </div>
        <div className="grid-3">
          <Field label="Total CTC"><input className="input" name="ctc" type="number" placeholder="Total CTC" required /></Field>
          <Field label="Fixed"><input className="input" name="fixed" type="number" placeholder="Fixed" /></Field>
          <Field label="Variable"><input className="input" name="variable" type="number" placeholder="Variable" /></Field>
        </div>
        <div className="grid-2">
          <Field label="Offer expiry date"><input className="input" name="expiresAt" type="date" /></Field>
          <Field label="Offer letter (optional)"><input className="input file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" /></Field>
        </div>
        <button className="btn btn-accent" disabled={busy}>{busy ? 'Issuing…' : 'Issue verified offer'}</button>
      </form>
    </Card>
  );
}
