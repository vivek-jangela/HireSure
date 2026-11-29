import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { DashCtx } from '../DashContext';
import Icon from '../components/Icon';
import { Badge, Logo } from '../components/common';
import Home from '../views/Home';
import { Offers } from '../views/Offers';
import { Upload, Issue } from '../views/OfferForms';
import { Consent, Check } from '../views/Consent';
import { Market, Compare, Shield } from '../views/Insights';
import { Report, Standing, Alerts } from '../views/Safety';
import PassportView from '../views/PassportView';
import { Overview, Users, Reports, Appeals } from '../views/Admin';

const NAV = {
  home: ['Home', 'home', 'Your dashboard at a glance'],
  offers: ['Offers', 'file', 'Every offer, its trust score and audit trail'],
  upload: ['Upload Offer', 'upload', 'Submit an offer letter for verification'],
  issue: ['Issue Offer', 'pen', 'Create an official, verified offer'],
  compare: ['Compare Offers', 'scale', 'See how your verified offers stack up'],
  passport: ['Offer Passport', 'idcard', 'Share proof of verified offers, without salary'],
  consent: ['Consent', 'lock', 'Control who can see your compensation'],
  check: ['Candidate Check', 'search', "Check a candidate's other offers, with consent"],
  market: ['Transparency', 'chart', 'Verified-only market compensation'],
  shield: ['Scam Shield', 'shield', 'Instant fraud check for any offer message'],
  report: ['Report Fraud', 'flag', 'Flag a fake or misleading offer'],
  standing: ['Blacklist & Appeals', 'ban', 'Your standing and any appeals'],
  alerts: ['Alerts', 'bell', 'Notifications about your offers and requests'],
  overview: ['Overview', 'trend', 'Placement coordinator / admin dashboard'],
  users: ['Users', 'users', 'Users and organization verification'],
  reports: ['Fraud Cases', 'alert', 'Fraud investigation queue'],
  appeals: ['Appeals', 'inbox', 'Review blacklist appeals'],
};

const ORG = ['home', 'offers', 'issue', 'check', 'market', 'report', 'standing', 'alerts'];
const TABS = {
  candidate: ['home', 'offers', 'upload', 'compare', 'passport', 'consent', 'market', 'shield', 'report', 'standing', 'alerts'],
  hr: ORG,
  company: ORG,
  admin: ['overview', 'users', 'offers', 'reports', 'appeals', 'market', 'alerts'],
};

const VIEWS = {
  home: Home, offers: Offers, upload: Upload, issue: Issue, compare: Compare, passport: PassportView, consent: Consent,
  check: Check, market: Market, shield: Shield, report: Report, standing: Standing, alerts: Alerts,
  overview: Overview, users: Users, reports: Reports, appeals: Appeals,
};

export default function Shell({ me, onLogout }) {
  const tabs = TABS[me.role];
  const [tab, setTab] = useState(tabs[0]);
  const [ver, setVer] = useState(0);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const refreshCount = useCallback(
    () => api('/notifications').then((n) => setUnread(n.filter((x) => !x.read).length)).catch(() => {}),
    []
  );
  useEffect(() => { refreshCount(); }, [refreshCount, tab, ver]);

  const go = useCallback((t) => {
    setTab(t);
    setOpen(false);
    window.scrollTo(0, 0);
  }, []);
  const refresh = useCallback(() => setVer((v) => v + 1), []);
  const ctx = useMemo(() => ({ me, go, refresh, refreshCount }), [me, go, refresh, refreshCount]);

  const View = VIEWS[tab];
  const [title, , sub] = NAV[tab];
  const org = me.role !== 'candidate' && me.role !== 'admin';

  return (
    <DashCtx.Provider value={ctx}>
      <div className="shell">
        <div className={'scrim' + (open ? ' show' : '')} onClick={() => setOpen(false)} />
        <aside className={'side' + (open ? ' open' : '')}>
          <div className="side-top"><Logo /></div>
          <nav className="side-nav" aria-label="Main">
            {tabs.map((t) => (
              <button key={t} className={'nv' + (t === tab ? ' on' : '')} onClick={() => go(t)}>
                <Icon name={NAV[t][1]} size={19} />
                <span>{NAV[t][0]}</span>
                {t === 'alerts' && unread > 0 && <em className="count">{unread}</em>}
              </button>
            ))}
          </nav>
          <div className="me">
            <div className="me-row">
              <div className="avatar">{me.name?.[0]}</div>
              <div className="me-info">
                <b>{me.name}</b>
                <span title={me.email}>{me.email}</span>
              </div>
            </div>
            <div className="me-badges">
              <Badge tone="neutral">{me.role}</Badge>
              {me.company && <span className="mut">{me.company}</span>}
            </div>
            <button className="btn btn-light btn-sm btn-block" onClick={onLogout}>
              <Icon name="logout" size={16} /> Logout
            </button>
          </div>
        </aside>

        <div className="content">
          <header className="topbar">
            <button className="icon-btn burger" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
            <div className="crumbs crumbs-dark">
              <span>Dashboard</span><Icon name="arrow" size={13} /><span className="cur">{title}</span>
            </div>
            <div className="topbar-right">
              <button className="icon-btn bell" onClick={() => go('alerts')} aria-label="Alerts">
                <Icon name="bell" size={20} />
                {unread > 0 && <em className="count">{unread}</em>}
              </button>
              {org && (me.verified ? <Badge>Verified</Badge> : <Badge>Pending Verification</Badge>)}
              {me.blacklisted && <Badge>Blacklisted</Badge>}
            </div>
          </header>

          <main className="main">
            <div className="page-head">
              <h1>{title}</h1>
              <div className="title-bar" />
              <p>{sub}</p>
            </div>
            <View key={tab + ':' + ver} />
          </main>
        </div>
      </div>
    </DashCtx.Provider>
  );
}
