import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Logo } from '../components/common';
import { ShieldTool, VerifyTool } from '../components/PublicTools';

const FEATURES = [
  { icon: 'history', title: 'Tamper-proof audit trail', text: 'Every offer gets a unique Offer ID and a hash-chained history. Edit the past and the chain breaks.' },
  { icon: 'lock', title: 'Consent-based salary sharing', text: 'You decide who sees your compensation, field by field, with an expiry date you control.' },
  { icon: 'shield', title: 'Scam Shield', text: 'Paste any suspicious offer message and get an instant, explainable fraud risk check.' },
  { icon: 'idcard', title: 'Verified Offer Passport', text: 'Share a link that proves your verified offers to recruiters, with no salary exposed.' },
  { icon: 'ban', title: 'Fair blacklist & appeals', text: 'Bad actors are removed on evidence, after investigation, and everyone can appeal.' },
  { icon: 'chart', title: 'Transparent market data', text: 'Verified-only salary benchmarks, protected by k-anonymity so nobody can be singled out.' },
];

const STEPS = [
  { n: '01', title: 'Issue or upload', text: 'Companies issue official offers with a unique ID. Candidates upload letters, which are hashed to catch duplicates and reuse.' },
  { n: '02', title: 'Verify and score', text: 'A rule-based risk engine explains every flag. Matching company records are verified automatically.' },
  { n: '03', title: 'Share with control', text: 'Use consent requests and expiring passport links, so only the right people see the right details.' },
];

const AUDIENCES = [
  { icon: 'user', title: 'Candidates', items: ['Upload and verify every offer', 'Compare offers against the market', 'Control who sees your salary'] },
  { icon: 'briefcase', title: 'HR & companies', items: ['Issue verified, trackable offers', 'Check for competing offers with consent', 'Verify candidate-submitted letters'] },
  { icon: 'shieldcheck', title: 'Placement admins', items: ['Approve organizations', 'Investigate fraud reports', 'Verify audit-ledger integrity'] },
];

export default function Landing({ onAuth }) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const jump = (id) => (e) => {
    e.preventDefault();
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="landing">
      {/* floating pill navigation */}
      <header className={'nav-wrap' + (scrolled ? ' scrolled' : '')}>
        <nav className="nav">
          <Logo />
          <div className={'nav-links' + (menu ? ' open' : '')}>
            <a href="#features" onClick={jump('features')}>Features</a>
            <a href="#how" onClick={jump('how')}>How it works</a>
            <a href="#tools" onClick={jump('tools')}>Free tools</a>
            <a href="#who" onClick={jump('who')}>Who it's for</a>
            <div className="nav-cta-mobile">
              <button className="btn btn-light" onClick={() => onAuth('login')}>Login</button>
              <button className="btn btn-accent" onClick={() => onAuth('signup')}>Get started</button>
            </div>
          </div>
          <div className="nav-cta">
            <button className="btn btn-ghost btn-sm" onClick={() => onAuth('login')}>
              Login <Icon name="logout" size={16} />
            </button>
            <button className="btn btn-accent btn-sm" onClick={() => onAuth('signup')}>Get started</button>
          </div>
          <button className="icon-btn nav-burger" onClick={() => setMenu(!menu)} aria-label="Menu">
            <Icon name={menu ? 'x' : 'menu'} />
          </button>
        </nav>
      </header>

      {/* hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><i /> Verified recruitment network</span>
            <h1>
              Hiring you can trust.
              <br />
              <span className="accent-text">Every offer verified.</span>
            </h1>
            <div className="title-bar" />
            <p className="lead">
              HireSure connects candidates, HR teams and companies on one trusted network, so fake letters, duplicate offers and
              salary lies stop here.
            </p>
            <div className="hero-cta">
              <button className="btn btn-accent btn-lg" onClick={() => onAuth('signup')}>
                Get started free <Icon name="arrow" size={18} />
              </button>
              <button className="btn btn-light btn-lg" onClick={jump('tools')}>Verify an Offer ID</button>
            </div>
            <ul className="hero-points">
              <li><Icon name="check" size={16} /> Free for candidates</li>
              <li><Icon name="check" size={16} /> Salary stays private</li>
              <li><Icon name="check" size={16} /> Demo accounts included</li>
            </ul>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="mock">
              <div className="mock-bar">
                <Logo light />
                <span className="mock-dots"><i /><i /><i /></span>
              </div>
              <div className="mock-body">
                <small className="mock-eyebrow">SAMPLE VERIFIED OFFER</small>
                <div className="mock-card">
                  <div className="mock-top">
                    <div>
                      <b>Software Engineer</b>
                      <span>Infyra Systems</span>
                    </div>
                    <span className="badge badge-ok">Verified</span>
                  </div>
                  <div className="mock-id"><Icon name="fingerprint" size={16} /> HS-2026-AB12CD</div>
                  <div className="mock-trust">
                    <span>Trust score</span><b>96/100</b>
                  </div>
                  <div className="bar"><i style={{ width: '96%', background: 'var(--ok)' }} /></div>
                  <div className="mock-chain"><Icon name="link" size={15} /> Audit ledger intact · 4 entries</div>
                </div>
              </div>
            </div>
            <div className="float-chip chip-a"><span className="dot ok" /> Scam Shield: Low risk</div>
            <div className="float-chip chip-b"><Icon name="idcard" size={16} /> Passport link · salary hidden</div>
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow eyebrow-plain">Why HireSure</span>
            <h2>Everything you need to trust an offer</h2>
            <div className="title-bar center" />
            <p className="lead">Built around transparency, consent and evidence, not guesswork.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <article className="feature" key={f.title}>
                <div className="tile tile-brand"><Icon name={f.icon} size={22} /></div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="section section-soft">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow eyebrow-plain">How it works</span>
            <h2>Three steps to a verified offer</h2>
            <div className="title-bar center" />
          </div>
          <div className="steps">
            {STEPS.map((s) => (
              <div className="step" key={s.n}>
                <div className="step-n">{s.n}<span>/</span></div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* public tools */}
      <section id="tools" className="section band">
        <div className="container">
          <div className="section-head on-dark">
            <span className="eyebrow eyebrow-dark">Free public tools</span>
            <h2>Check before you trust</h2>
            <div className="title-bar center accent" />
            <p className="lead">No account needed. Verify an Offer ID or run any suspicious message through Scam Shield.</p>
          </div>
          <div className="tools-grid">
            <VerifyTool />
            <ShieldTool />
          </div>
        </div>
      </section>

      {/* audiences */}
      <section id="who" className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow eyebrow-plain">Who it's for</span>
            <h2>One network, three perspectives</h2>
            <div className="title-bar center" />
          </div>
          <div className="aud-grid">
            {AUDIENCES.map((a) => (
              <div className="aud" key={a.title}>
                <div className="tile tile-dark"><Icon name={a.icon} size={22} /></div>
                <h3>{a.title}</h3>
                <ul>
                  {a.items.map((i) => (
                    <li key={i}><Icon name="checkcircle" size={17} /> {i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta">
            <div>
              <h2>Ready to hire and get hired with confidence?</h2>
              <p>Create a free account, or jump in with a ready-made demo account.</p>
            </div>
            <div className="cta-actions">
              <button className="btn btn-accent btn-lg" onClick={() => onAuth('signup')}>Create account</button>
              <button className="btn btn-outline-light btn-lg" onClick={() => onAuth('login')}>Try a demo</button>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Logo />
            <p className="mut">Verified recruitment offers. Every offer verified, every salary protected.</p>
          </div>
          <div className="footer-links">
            <a href="#tools" onClick={jump('tools')}>Verify an Offer ID</a>
            <a href="#tools" onClick={jump('tools')}>Scam Shield</a>
            <a href="#login" onClick={(e) => { e.preventDefault(); onAuth('login'); }}>Login</a>
          </div>
        </div>
        <div className="container footer-base">© {new Date().getFullYear()} HireSure. All rights reserved.</div>
      </footer>
    </div>
  );
}
