import { api } from '../api';
import { useApi } from '../hooks';
import { useDash } from '../DashContext';
import { useUI } from '../components/ui';
import Icon from '../components/Icon';
import { Empty, ErrorBox, Loading, SectionTitle, Stat } from '../components/common';

function Action({ icon, title, desc, onClick }) {
  return (
    <button className="action" onClick={onClick}>
      <div className="tile tile-brand"><Icon name={icon} size={21} /></div>
      <div>
        <b>{title}</b>
        <span>{desc}</span>
      </div>
      <Icon name="arrow" size={18} className="action-go" />
    </button>
  );
}

export default function Home() {
  const { me, go, refresh } = useDash();
  const { run, notify } = useUI();
  const { data, loading, error } = useApi(['/offers', '/consents']);

  const loadDemo = () =>
    run(async () => {
      await api('/demo/load', { method: 'POST' });
      notify('Sample data loaded - explore every section!');
      refresh();
    });

  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  const [o, c] = data;
  const cnt = (v) => o.filter((x) => x.verification === v).length;
  const first = me.name.split(' ')[0];
  const isC = me.role === 'candidate';
  const avg = o.length ? Math.round(o.reduce((a, b) => a + 100 - b.risk, 0) / o.length) : '-';

  return (
    <>
      <section className="welcome">
        <div>
          <span className="eyebrow eyebrow-dark"><i /> {isC ? 'Candidate' : 'Organization'} workspace</span>
          <h2>Welcome back, {first}</h2>
          <p>
            {isC
              ? 'Track every offer, check it against fraud signals and decide who sees your salary.'
              : 'Issue verified offers, review candidate letters and keep your hiring trustworthy.'}
          </p>
        </div>
        <div className="welcome-actions">
          {isC ? (
            <>
              <button className="btn btn-accent" onClick={() => go('upload')}>Upload an offer</button>
              <button className="btn btn-outline-light" onClick={() => go('shield')}>Scam Shield</button>
            </>
          ) : (
            <>
              <button className="btn btn-accent" onClick={() => go('issue')}>Issue an offer</button>
              <button className="btn btn-outline-light" onClick={() => go('offers')}>Review letters</button>
            </>
          )}
        </div>
      </section>

      {!isC && !me.verified && (
        <div className="notice notice-warn">
          <Icon name="clock" size={18} />
          <span>
            Your organization is waiting for admin verification. You can browse, but issuing and verifying offers unlock once
            approved. Demo: log in as <b>hr@technova.com</b> / Demo@123.
          </span>
        </div>
      )}

      {isC ? (
        <div className="stats">
          <Stat value={o.length} label="My offers" icon="file" />
          <Stat value={cnt('Verified')} label="Verified" icon="checkcircle" tone="ok" />
          <Stat value={cnt('Pending Verification')} label="Awaiting verification" icon="clock" tone="warn" />
          <Stat value={avg} label="Avg trust score" icon="shieldcheck" tone="accent" />
          <Stat value={c.filter((x) => x.status === 'pending').length} label="Consent requests" icon="lock" />
        </div>
      ) : (
        <div className="stats">
          <Stat value={o.length} label="Offers handled" icon="file" />
          <Stat value={cnt('Verified')} label="Verified" icon="checkcircle" tone="ok" />
          <Stat value={cnt('Pending Verification')} label="To verify" icon="clock" tone="warn" />
          <Stat value={c.filter((x) => x.status === 'granted').length} label="Consents granted" icon="lock" />
          <Stat value={cnt('Rejected')} label="Rejected" icon="x" tone="bad" />
        </div>
      )}

      {isC && !o.length && (
        <Empty
          icon="sparkles"
          title="Welcome to HireSure"
          actions={
            <>
              <button className="btn btn-accent" onClick={loadDemo}>Load sample data</button>
              <button className="btn btn-light" onClick={() => go('upload')}>Upload offer</button>
            </>
          }
        >
          Upload your first offer letter, or load sample data to see every section working with real content.
        </Empty>
      )}

      <SectionTitle>Quick actions</SectionTitle>
      <div className="actions">
        {isC ? (
          <>
            <Action icon="upload" title="Upload an offer" desc="Submit a letter for verification" onClick={() => go('upload')} />
            <Action icon="shield" title="Scam Shield" desc="Check a suspicious offer message" onClick={() => go('shield')} />
            <Action icon="idcard" title="Offer Passport" desc="Share verified offers, no salary" onClick={() => go('passport')} />
            <Action icon="scale" title="Compare offers" desc="See how offers stack up vs market" onClick={() => go('compare')} />
            <Action icon="lock" title="Manage consent" desc="Control who sees your salary" onClick={() => go('consent')} />
            <Action icon="flag" title="Report fraud" desc="Flag a fake or misleading offer" onClick={() => go('report')} />
            <Action icon="sparkles" title="Load sample data" desc="Fill every section with example data" onClick={loadDemo} />
          </>
        ) : (
          <>
            <Action icon="pen" title="Issue an offer" desc="Create an official verified offer" onClick={() => go('issue')} />
            <Action icon="file" title="Verify submitted letters" desc={cnt('Pending Verification') + ' waiting for you'} onClick={() => go('offers')} />
            <Action icon="search" title="Check a candidate" desc="Ask consent to see other offers" onClick={() => go('check')} />
            <Action icon="chart" title="Transparency" desc="Market compensation (verified only)" onClick={() => go('market')} />
            <Action icon="flag" title="Report fraud" desc="Flag a fake offer or recruiter" onClick={() => go('report')} />
          </>
        )}
      </div>
    </>
  );
}
