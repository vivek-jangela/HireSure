import { useApi } from '../hooks';
import { Card, ErrorBox, Loading, SectionTitle } from '../components/common';
import { ShieldTool } from '../components/PublicTools';
import { inr } from '../utils';

function Tbl({ rows, withCompany }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {withCompany && <th>Company</th>}
            <th>Role</th><th>Offers</th><th>Min</th><th>Median</th><th>Max</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {withCompany && <td>{r.company}</td>}
              <td>{r.role}</td>
              <td>{r.count}</td>
              <td>{inr(r.min)}</td>
              <td><b>{inr(r.median)}</b></td>
              <td>{inr(r.max)}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={withCompany ? 6 : 5} className="mut">No data yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Market() {
  const { data: t, loading, error } = useApi('/transparency');
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  return (
    <>
      <div className="notice notice-info">
        Only <b>verified</b> offers are shown. Groups with fewer than {t.k} offers are hidden (k-anonymity) so no individual can
        be identified. Hidden groups: {t.hidden}
      </div>
      <Card>
        <SectionTitle>By role (market)</SectionTitle>
        <Tbl rows={t.byRole} />
      </Card>
      <Card>
        <SectionTitle>By company & role</SectionTitle>
        <Tbl rows={t.byCompany} withCompany />
      </Card>
    </>
  );
}

export function Compare() {
  const { data, loading, error } = useApi(['/offers', '/transparency']);
  if (loading) return <Loading />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  const [offers, t] = data;
  const ok = offers.filter((x) => x.verification === 'Verified').sort((a, b) => b.ctc - a.ctc);
  if (!ok.length) return <p className="mut">No verified offers yet to compare.</p>;

  return (
    <>
      <Card>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Company</th><th>Role</th><th>CTC</th><th>Fixed %</th><th>Variable %</th><th>Fixed / month</th><th>vs market median</th></tr>
            </thead>
            <tbody>
              {ok.map((x) => {
                const m = t.byRole.find((r) => r.role.toLowerCase() === x.role.toLowerCase());
                const d = m ? Math.round(((x.ctc - m.median) / m.median) * 100) : null;
                return (
                  <tr key={x.id}>
                    <td>{x.company}</td>
                    <td>{x.role}</td>
                    <td><b>{inr(x.ctc)}</b></td>
                    <td>{Math.round((x.fixed / x.ctc) * 100)}%</td>
                    <td>{Math.round((x.variable / x.ctc) * 100)}%</td>
                    <td>{inr(Math.round(x.fixed / 12))}</td>
                    <td>
                      {d === null ? (
                        <span className="mut">not enough data</span>
                      ) : (
                        <span className={d >= 0 ? 'text-ok' : 'text-warn'}>{d >= 0 ? '+' : ''}{d}%</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mut">
        Only verified offers are compared. Fixed/month is pre-tax. Variable pay is not guaranteed - prefer higher fixed share when
        CTCs are close.
      </p>
    </>
  );
}

export function Shield() {
  return (
    <div className="narrow">
      <ShieldTool />
    </div>
  );
}
