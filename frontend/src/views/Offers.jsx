import { api, openLetter } from '../api';
import { useApi } from '../hooks';
import { useDash } from '../DashContext';
import { useUI } from '../components/ui';
import Icon from '../components/Icon';
import { Badge, Bar, Card, Empty, ErrorBox, Flags, Loading } from '../components/common';
import { inr, riskColor } from '../utils';

function OfferCard({ o, onChange }) {
  const { me } = useDash();
  const { run, notify, openModal, ask } = useUI();
  const isC = me.role === 'candidate';
  const statuses = ['Offered', 'Accepted', 'Declined', 'Withdrawn', 'Joined'].filter((s) =>
    isC ? ['Accepted', 'Declined', 'Joined'].includes(s) : true
  );
  const trust = 100 - o.risk;

  const setStatus = (s) =>
    s &&
    run(async () => {
      await api(`/offers/${o.id}/status`, { method: 'POST', body: { status: s } });
      notify('Status updated');
      onChange();
    });

  const decide = (decision) =>
    run(async () => {
      const note = await ask(decision === 'Verified' ? 'Verify this offer' : 'Reject this offer', {
        label: 'Reason / note for the audit trail',
        confirm: decision === 'Verified' ? 'Verify' : 'Reject',
      });
      if (note === null) return;
      await api(`/offers/${o.id}/verify`, { method: 'POST', body: { decision, note } });
      notify('Offer ' + decision);
      onChange();
    });

  const audit = () =>
    run(async () => {
      const a = await api(`/offers/${o.id}/audit`);
      openModal(
        'Digital audit trail',
        <>
          <p className="mut">Each entry is hash-chained to the previous one - editing history breaks the chain.</p>
          <div className="timeline">
            {a.map((x, i) => (
              <div className="tl-item" key={i}>
                <i />
                <div>
                  <b>{x.action}</b> <span className="mut">by {x.actor}</span>
                  <div className="mut">{x.ts} {x.detail}</div>
                  <code>{x.hash}</code>
                </div>
              </div>
            ))}
            {!a.length && <p>No entries</p>}
          </div>
        </>
      );
    });

  return (
    <Card className="offer">
      <div className="offer-head">
        <div>
          <h3>{o.company}</h3>
          <div className="offer-role">{o.role}</div>
        </div>
        <div className="badge-row">
          <Badge>{o.verification}</Badge>
          <Badge>{o.status}</Badge>
        </div>
      </div>
      <div className="mut offer-meta">
        <span>{o.offer_id}</span> · <span>{o.source}</span> · <span>{o.candidate_email}</span>
      </div>
      <div className="offer-ctc">
        <div>
          <span className="mut">Total CTC</span>
          <b>{inr(o.ctc)}</b>
        </div>
        <div>
          <span className="mut">Fixed</span>
          <b>{inr(o.fixed)}</b>
        </div>
        <div>
          <span className="mut">Variable</span>
          <b>{inr(o.variable)}</b>
        </div>
      </div>
      <div className="trust">
        <span className="mut">Trust score</span>
        <b style={{ color: riskColor(o.risk) }}>{trust}/100</b>
      </div>
      <Bar pct={trust} color={riskColor(o.risk)} />
      <Flags items={o.flags} />
      <div className="offer-actions">
        <select className="input input-sm" value="" onChange={(e) => setStatus(e.target.value)} aria-label="Update status">
          <option value="">Update status…</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn btn-light btn-sm" onClick={audit}><Icon name="history" size={16} /> Audit trail</button>
        {o.has_file && (
          <button className="btn btn-light btn-sm" onClick={() => run(() => openLetter(o.id))}>
            <Icon name="file" size={16} /> View letter
          </button>
        )}
        {!isC && o.verification === 'Pending Verification' && (
          <>
            <button className="btn btn-dark btn-sm" onClick={() => decide('Verified')}>Verify</button>
            <button className="btn btn-danger btn-sm" onClick={() => decide('Rejected')}>Reject</button>
          </>
        )}
      </div>
    </Card>
  );
}

export function Offers() {
  const { me, go, refresh } = useDash();
  const { data, loading, error, reload } = useApi('/offers');
  const { run, notify } = useUI();
  const isC = me.role === 'candidate';

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!data.length)
    return (
      <Empty
        icon="file"
        title="No offers yet"
        actions={
          isC ? (
            <>
              <button className="btn btn-accent" onClick={() => go('upload')}>Upload offer</button>
              <button
                className="btn btn-light"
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
            </>
          ) : (
            <button className="btn btn-accent" onClick={() => go('issue')}>Issue offer</button>
          )
        }
      >
        {isC ? 'Upload an offer letter, or load sample data to see how verification works.' : 'Issue your first verified offer to a candidate.'}
      </Empty>
    );

  return (
    <div className="cards">
      {data.map((o) => <OfferCard key={o.id} o={o} onChange={reload} />)}
    </div>
  );
}
