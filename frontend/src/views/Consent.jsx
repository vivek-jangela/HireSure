import { useState } from 'react';
import { api } from '../api';
import { useApi } from '../hooks';
import { useDash } from '../DashContext';
import { useUI } from '../components/ui';
import Icon from '../components/Icon';
import { Badge, Card, Empty, ErrorBox, Loading } from '../components/common';
import { cap, day, formObj, inr } from '../utils';

const FIELDS = ['ctc', 'fixed', 'variable', 'status'];

function ConsentItem({ x, onChange }) {
  const { run, notify } = useUI();
  const [fields, setFields] = useState(FIELDS);
  const [days, setDays] = useState(7);
  const toggle = (k) => setFields(fields.includes(k) ? fields.filter((f) => f !== k) : [...fields, k]);

  const respond = (decision) =>
    run(async () => {
      await api(`/consents/${x.id}/respond`, { method: 'POST', body: { decision, fields, days } });
      onChange();
    });
  const revoke = () =>
    run(async () => {
      await api(`/consents/${x.id}/revoke`, { method: 'POST' });
      notify('Access revoked');
      onChange();
    });

  return (
    <Card className="consent">
      <div className="consent-head">
        <div className="avatar">{x.rname?.[0]}</div>
        <div>
          <b>{x.rname}</b>
          <div className="mut">{x.rcompany}</div>
        </div>
        <Badge>{cap(x.status)}</Badge>
      </div>

      {x.status === 'pending' && (
        <>
          <p className="mut">Choose what this person may see, and for how long.</p>
          <div className="chips">
            {FIELDS.map((k) => (
              <label key={k} className={'chip' + (fields.includes(k) ? ' on' : '')}>
                <input type="checkbox" checked={fields.includes(k)} onChange={() => toggle(k)} />
                {fields.includes(k) && <Icon name="check" size={14} />} {k}
              </label>
            ))}
            <label className="chip chip-days">
              Expires in
              <input type="number" min="1" max="90" value={days} onChange={(e) => setDays(e.target.value)} /> days
            </label>
          </div>
          <div className="row-actions">
            <button className="btn btn-dark btn-sm" onClick={() => respond('grant')}>Grant access</button>
            <button className="btn btn-danger btn-sm" onClick={() => respond('deny')}>Deny</button>
          </div>
        </>
      )}
      {x.status === 'granted' && (
        <>
          <div className="mut">Fields: {x.fields} · expires {day(x.expires_at)}</div>
          <div className="row-actions">
            <button className="btn btn-danger btn-sm" onClick={revoke}>Revoke access</button>
          </div>
        </>
      )}
    </Card>
  );
}

export function Consent() {
  const { refresh } = useDash();
  const { run, notify } = useUI();
  const { data, loading, error, reload } = useApi('/consents');
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data.length)
    return (
      <Empty
        icon="lock"
        title="No consent requests yet"
        actions={
          <button
            className="btn btn-accent"
            onClick={() =>
              run(async () => {
                await api('/demo/load', { method: 'POST' });
                notify('Sample data loaded - explore every section!');
                refresh();
              })
            }
          >
            Load sample data
          </button>
        }
      >
        HR must ask your permission before they can see any salary. Load sample data to see the full flow.
      </Empty>
    );
  return (
    <>
      <p className="lead-sm">Who can see my compensation?</p>
      <div className="cards">
        {data.map((x) => <ConsentItem key={x.id} x={x} onChange={reload} />)}
      </div>
    </>
  );
}

export function Check() {
  const { run, notify } = useUI();
  const [email, setEmail] = useState('');
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);

  const search = (e) => {
    e?.preventDefault();
    setBusy(true);
    run(async () => setR(await api('/hr/check?email=' + encodeURIComponent(email)))).finally(() => setBusy(false));
  };
  const request = () =>
    run(async () => {
      await api('/consents/request', { method: 'POST', body: { email } });
      notify('Consent request sent');
      search();
    });

  return (
    <>
      <Card className="form-card">
        <form onSubmit={search} className="inline-form">
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Candidate email" required />
          <button className="btn btn-dark" disabled={busy}><Icon name="search" size={17} /> Check</button>
        </form>
      </Card>
      {r && (
        <Card className="check-result">
          {!r.found ? (
            <div className="notice notice-bad">No candidate registered with this email.</div>
          ) : r.consent !== 'granted' ? (
            <>
              <div className="consent-head">
                <div className="avatar">{r.name?.[0]}</div>
                <div><b>{r.name}</b><div className="mut">Consent status</div></div>
                <Badge>{cap(r.consent)}</Badge>
              </div>
              {['none', 'denied', 'expired', 'revoked'].includes(r.consent) ? (
                <button className="btn btn-accent btn-sm" onClick={request}>Request consent</button>
              ) : (
                <p className="mut">Waiting for the candidate to respond.</p>
              )}
            </>
          ) : (
            <>
              <p>
                <b>{r.name}</b> holds {r.holdsOtherOffer ? <b className="text-warn">other verified offer(s)</b> : <b>no other verified offers</b>}{' '}
                <span className="mut">(consent until {day(r.expires_at)})</span>
              </p>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>ID</th><th>Company</th><th>Role</th><th>CTC</th><th>Fixed</th><th>Var</th><th>Status</th></tr></thead>
                  <tbody>
                    {r.offers.map((o) => (
                      <tr key={o.offer_id}>
                        <td>{o.offer_id}</td><td>{o.company}</td><td>{o.role}</td>
                        <td>{o.ctc ? inr(o.ctc) : <Icon name="lock" size={14} />}</td>
                        <td>{o.fixed ? inr(o.fixed) : <Icon name="lock" size={14} />}</td>
                        <td>{o.variable ? inr(o.variable) : <Icon name="lock" size={14} />}</td>
                        <td>{o.status || <Icon name="lock" size={14} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      )}
    </>
  );
}
