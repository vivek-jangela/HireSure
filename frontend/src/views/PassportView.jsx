import { useState } from 'react';
import { api } from '../api';
import { useApi } from '../hooks';
import { useUI } from '../components/ui';
import Icon from '../components/Icon';
import { Badge, Card, ErrorBox, Loading, SectionTitle } from '../components/common';
import { day } from '../utils';

export default function PassportView() {
  const { run, notify } = useUI();
  const { data, loading, error, reload } = useApi('/passport');
  const [days, setDays] = useState(14);

  const create = (e) => {
    e.preventDefault();
    run(async () => {
      await api('/passport', { method: 'POST', body: { days } });
      reload();
    });
  };
  const revoke = (t) =>
    run(async () => {
      await api(`/passport/${t}/revoke`, { method: 'POST' });
      reload();
    });
  const copy = (u) =>
    run(async () => {
      await navigator.clipboard.writeText(u);
      notify('Link copied');
    });

  return (
    <>
      <Card className="form-card">
        <p className="mut">
          Create a link that shows only your <b>verified</b> offers (company, role, status). Salary is never included. Share it with
          recruiters or your college placement cell; revoke anytime.
        </p>
        <form onSubmit={create} className="inline-form">
          <div className="input-suffix">
            <input className="input" type="number" min="1" max="90" value={days} onChange={(e) => setDays(e.target.value)} aria-label="Days valid" />
            <span>days valid</span>
          </div>
          <button className="btn btn-accent"><Icon name="link" size={17} /> Create link</button>
        </form>
      </Card>

      <SectionTitle>Your links</SectionTitle>
      {loading ? <Loading /> : error ? <ErrorBox>{error}</ErrorBox> : data.length ? (
        <div className="cards">
          {data.map((x) => {
            const live = !x.revoked && x.expires_at > new Date().toISOString();
            const u = location.origin + '/p/' + x.token;
            return (
              <Card key={x.token}>
                <div className="offer-head">
                  <span className="mut">Expires {day(x.expires_at)}</span>
                  <Badge>{live ? 'Verified' : 'Expired'}</Badge>
                </div>
                <code className="linkbox">{u}</code>
                {live && (
                  <div className="row-actions">
                    <button className="btn btn-light btn-sm" onClick={() => copy(u)}><Icon name="copy" size={16} /> Copy</button>
                    <button className="btn btn-danger btn-sm" onClick={() => revoke(x.token)}>Revoke</button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : <p className="mut">No links yet.</p>}
    </>
  );
}
