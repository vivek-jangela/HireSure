import { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, Card, Loading, Logo } from '../components/common';
import Icon from '../components/Icon';
import { day } from '../utils';

// Public, no-login page opened from a candidate's Offer Passport link (/p/:token)
export default function PublicPassport({ token }) {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    api('/passport/' + token)
      .then((data) => setState({ data }))
      .catch((e) => setState({ error: e.message }));
  }, [token]);

  return (
    <div className="pass-page">
      <div className="pass-hero">
        <div className="container">
          <Logo light />
          <h1>Verified Offer Passport</h1>
          <div className="title-bar center accent" />
        </div>
      </div>
      <div className="container pass-body">
        {state.loading && <Loading />}
        {state.error && (
          <Card className="notice-bad pass-card">
            <Icon name="alert" size={20} /> {state.error}
          </Card>
        )}
        {state.data && (
          <>
            <Card className="pass-card">
              <div className="pass-who">
                <div className="avatar">{state.data.name?.[0]}</div>
                <div>
                  <h2>{state.data.name}</h2>
                  <p className="mut">
                    Verified by HireSure · link valid until {day(state.data.expires_at)} · salary details are never shown here
                  </p>
                </div>
              </div>
            </Card>
            {state.data.offers.length ? (
              state.data.offers.map((o) => (
                <Card key={o.offer_id} className="pass-card pass-offer">
                  <div>
                    <b>{o.company}</b> <span className="mut">·</span> {o.role}
                    <div className="mut">{o.offer_id} · issued {day(o.created_at)}</div>
                  </div>
                  <div className="badge-row">
                    <Badge>Verified</Badge>
                    <Badge>{o.status}</Badge>
                  </div>
                </Card>
              ))
            ) : (
              <p className="mut center-text">No verified offers yet.</p>
            )}
            <p className="center-text">
              <a className="link" href="/">Open HireSure →</a>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
