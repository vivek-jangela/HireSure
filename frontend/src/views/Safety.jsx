import { useEffect, useState } from 'react';
import { api } from '../api';
import { useApi } from '../hooks';
import { useDash } from '../DashContext';
import { useUI } from '../components/ui';
import Icon from '../components/Icon';
import { Badge, Card, ErrorBox, Field, Loading, SectionTitle } from '../components/common';
import { day, formObj } from '../utils';

export function Report() {
  const { run, notify } = useUI();
  const { data, loading, error, reload } = useApi('/reports');
  const [busy, setBusy] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    run(async () => {
      await api('/reports', { method: 'POST', body: formObj(form) });
      notify('Report sent for investigation');
      form.reset();
      reload();
    }).finally(() => setBusy(false));
  };

  return (
    <>
      <Card className="form-card">
        <form onSubmit={submit}>
          <div className="grid-2">
            <Field label="Report against">
              <select className="input" name="targetType">
                <option value="company">Company</option>
                <option value="hr">HR professional</option>
                <option value="candidate">Candidate</option>
              </select>
            </Field>
            <Field label="Name or email">
              <input className="input" name="targetName" placeholder="Company name, or person's registered email" required />
            </Field>
          </div>
          <div className="grid-2">
            <Field label="Related Offer ID (optional)"><input className="input" name="offerId" placeholder="HS-2026-XXXXXX" /></Field>
            <Field label="Reason"><input className="input" name="reason" placeholder="e.g. fake letter, wrong salary" required /></Field>
          </div>
          <Field label="Evidence">
            <textarea className="input" name="evidence" rows={3} placeholder="What happened, links, dates (min 15 chars)" required />
          </Field>
          <button className="btn btn-dark" disabled={busy}><Icon name="flag" size={17} /> Submit report</button>
        </form>
      </Card>

      <SectionTitle>My reports</SectionTitle>
      {loading ? <Loading /> : error ? <ErrorBox>{error}</ErrorBox> : data.length ? (
        <div className="cards">
          {data.map((x) => (
            <Card key={x.id}>
              <div className="offer-head">
                <b>#{x.id} {x.target_name}</b>
                <Badge>{x.status}</Badge>
              </div>
              <div className="mut">{x.reason}{x.decision_note ? ' · Decision: ' + x.decision_note : ''}</div>
            </Card>
          ))}
        </div>
      ) : <p className="mut">None</p>}
    </>
  );
}

function AppealForm({ id, onDone }) {
  const { run, notify } = useUI();
  const [text, setText] = useState('');
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      await api('/appeals', { method: 'POST', body: { blacklistId: id, text } });
      notify('Appeal submitted');
      setText('');
      onDone();
    });
  };
  return (
    <form onSubmit={submit}>
      <textarea className="input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Explain why this decision should be reviewed" />
      <button className="btn btn-dark btn-sm">Submit appeal</button>
    </form>
  );
}

export function Standing() {
  const { data, loading, error, reload } = useApi(['/blacklist', '/appeals']);
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  const [b, a] = data;
  return (
    <>
      {b.length ? (
        <div className="cards">
          {b.map((x) => (
            <Card key={x.id}>
              <div className="offer-head">
                <b>{x.active ? 'Active' : 'Lifted'}</b>
                <Badge>{x.active ? 'Blacklisted' : 'Approved'}</Badge>
              </div>
              <div className="mut">Reason: {x.reason}</div>
              {x.active ? <AppealForm id={x.id} onDone={reload} /> : null}
            </Card>
          ))}
        </div>
      ) : (
        <div className="notice notice-ok"><Icon name="checkcircle" size={18} /> You are in good standing.</div>
      )}
      <SectionTitle>My appeals</SectionTitle>
      {a.length ? (
        <div className="cards">
          {a.map((x) => (
            <Card key={x.id}>
              <Badge>{x.status}</Badge> <span>{x.text}</span>
              <div className="mut">{x.note || ''}</div>
            </Card>
          ))}
        </div>
      ) : <p className="mut">None</p>}
    </>
  );
}

export function Alerts() {
  const { refreshCount } = useDash();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    api('/notifications')
      .then(async (n) => {
        setState({ data: n });
        await api('/notifications/read', { method: 'POST' });
        refreshCount();
      })
      .catch((e) => setState({ error: e.message }));
  }, [refreshCount]);

  if (state.loading) return <Loading />;
  if (state.error) return <ErrorBox>{state.error}</ErrorBox>;
  if (!state.data.length) return <p className="mut">Nothing yet</p>;
  return (
    <div className="alerts">
      {state.data.map((x) => (
        <div key={x.id} className={'alert-row' + (x.read ? '' : ' unread')}>
          <div className={'tile tile-sm ' + (x.read ? 'tile-neutral' : 'tile-accent')}><Icon name="bell" size={17} /></div>
          <div>
            <div>{x.text}</div>
            <div className="mut">{x.created_at.slice(0, 16).replace('T', ' ')}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
