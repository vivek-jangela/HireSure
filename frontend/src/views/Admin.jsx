import { useState } from 'react';
import { api } from '../api';
import { useApi } from '../hooks';
import { useUI } from '../components/ui';
import Icon from '../components/Icon';
import { Badge, Card, ErrorBox, Loading, Stat } from '../components/common';

export function Overview() {
  const { run } = useUI();
  const { data: s, loading, error } = useApi('/admin/stats');
  const [chain, setChain] = useState(null);
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;

  return (
    <>
      <div className="stats">
        <Stat value={s.openReports} label="Open fraud cases" icon="flag" tone="warn" />
        <Stat value={s.blacklisted} label="Active blacklist" icon="ban" tone="bad" />
        <Stat value={s.highRisk} label="High-risk offers" icon="alert" tone="accent" />
      </div>
      <div className="grid-2 align-start">
        <Card>
          <h3>Offers by status</h3>
          <div className="badge-row wrap">
            {s.offers.map((x) => (
              <span key={x.k} className="count-pill"><Badge>{x.k}</Badge> <b>{x.n}</b></span>
            ))}
          </div>
          <h3 className="mt">Users</h3>
          <div className="badge-row wrap">
            {s.users.map((x) => (
              <span key={x.k} className="count-pill"><Badge tone="neutral">{x.k}</Badge> <b>{x.n}</b></span>
            ))}
          </div>
        </Card>
        <Card>
          <h3>Audit ledger</h3>
          <p className="mut">Re-compute the hash chain to prove no entry has been edited or removed.</p>
          <button className="btn btn-dark" onClick={() => run(async () => setChain(await api('/audit/verify')))}>
            <Icon name="shieldcheck" size={17} /> Verify audit-ledger integrity
          </button>
          {chain && (
            chain.intact ? (
              <div className="notice notice-ok"><Icon name="checkcircle" size={18} /> Ledger intact - {chain.entries} entries, no tampering detected.</div>
            ) : (
              <div className="notice notice-bad"><Icon name="alert" size={18} /> TAMPERING detected at entry #{chain.brokenAt}</div>
            )
          )}
        </Card>
      </div>
    </>
  );
}

export function Users() {
  const { run } = useUI();
  const { data, loading, error, reload } = useApi('/admin/users');
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  const set = (id, v) =>
    run(async () => {
      await api(`/admin/users/${id}/verify`, { method: 'POST', body: { verified: v } });
      reload();
    });
  return (
    <Card>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Company</th><th>Verified</th><th /></tr></thead>
          <tbody>
            {data.map((x) => (
              <tr key={x.id}>
                <td><b>{x.name}</b></td>
                <td><Badge tone="neutral">{x.role}</Badge></td>
                <td>{x.email}</td>
                <td>{x.company || ''}</td>
                <td>{x.verified ? <span className="text-ok"><Icon name="checkcircle" size={18} /></span> : <span className="text-warn"><Icon name="clock" size={18} /></span>}</td>
                <td>
                  {x.role !== 'admin' && x.role !== 'candidate' && (
                    <button className={'btn btn-sm ' + (x.verified ? 'btn-light' : 'btn-dark')} onClick={() => set(x.id, x.verified ? 0 : 1)}>
                      {x.verified ? 'Unverify' : 'Verify'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function Reports() {
  const { run, ask } = useUI();
  const { data, loading, error, reload } = useApi('/reports');
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data.length) return <p className="mut">No reports</p>;

  const decide = (id, decision) =>
    run(async () => {
      const note = await ask(`Decision: ${decision}`, { label: 'Written reason (stored in the decision record)', required: true, confirm: 'Save decision' });
      if (!note) return;
      await api(`/reports/${id}/decide`, { method: 'POST', body: { decision, note } });
      reload();
    });

  return (
    <div className="cards">
      {data.map((x) => (
        <Card key={x.id}>
          <div className="offer-head">
            <b>#{x.id} {x.target_type}: {x.target_name}</b>
            <Badge>{x.status}</Badge>
          </div>
          <div className="mut">By {x.reporter} · offer {x.offer_id || '-'}</div>
          <p>{x.reason}</p>
          <p className="mut">Evidence: {x.evidence}</p>
          {x.decision_note && <p>Decision: {x.decision_note}</p>}
          {['Open', 'Investigating'].includes(x.status) && (
            <div className="row-actions">
              <button className="btn btn-light btn-sm" onClick={() => decide(x.id, 'Investigating')}>Investigate</button>
              <button className="btn btn-light btn-sm" onClick={() => decide(x.id, 'Dismissed')}>Dismiss</button>
              <button className="btn btn-danger btn-sm" onClick={() => decide(x.id, 'Blacklisted')}>Blacklist</button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

export function Appeals() {
  const { run, ask } = useUI();
  const { data, loading, error, reload } = useApi('/appeals');
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data.length) return <p className="mut">No appeals</p>;

  const decide = (id, decision) =>
    run(async () => {
      const note = await ask(decision === 'Approved' ? 'Approve appeal (lift blacklist)' : 'Reject appeal', { label: 'Reason', required: true, confirm: decision === 'Approved' ? 'Approve' : 'Reject' });
      if (!note) return;
      await api(`/appeals/${id}/decide`, { method: 'POST', body: { decision, note } });
      reload();
    });

  return (
    <div className="cards">
      {data.map((x) => (
        <Card key={x.id}>
          <div className="offer-head">
            <b>{x.email}</b>
            <Badge>{x.status}</Badge>
          </div>
          <div className="mut">Blacklist reason: {x.bl_reason}</div>
          <p>{x.text}</p>
          {x.status === 'Pending' ? (
            <div className="row-actions">
              <button className="btn btn-dark btn-sm" onClick={() => decide(x.id, 'Approved')}>Approve (lift)</button>
              <button className="btn btn-danger btn-sm" onClick={() => decide(x.id, 'Rejected')}>Reject</button>
            </div>
          ) : (
            <div className="mut">{x.note}</div>
          )}
        </Card>
      ))}
    </div>
  );
}
