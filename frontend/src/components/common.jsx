import Icon from './Icon';
import { cx } from '../utils';

const TONE = {
  Verified: 'ok', Joined: 'ok', Approved: 'ok', Accepted: 'ok', Granted: 'ok',
  Rejected: 'bad', Blacklisted: 'bad', Declined: 'bad', Withdrawn: 'bad', Denied: 'bad', Revoked: 'bad',
  'Pending Verification': 'warn', Open: 'warn', Investigating: 'warn', Pending: 'warn', Expired: 'warn',
  Offered: 'info',
};

export function Badge({ children, tone }) {
  return <span className={'badge badge-' + (tone || TONE[children] || 'neutral')}>{children}</span>;
}

export function Logo({ light, onClick }) {
  return (
    <span className={cx('logo', light && 'logo-light')} onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      <span className="logo-mark">
        <Icon name="shieldcheck" size={20} strokeWidth={2} />
      </span>
      <span className="logo-text">HireSure</span>
    </span>
  );
}

export function Card({ children, className, ...rest }) {
  return (
    <div className={cx('card', className)} {...rest}>
      {children}
    </div>
  );
}

export function Bar({ pct, color }) {
  return (
    <div className="bar">
      <i style={{ width: Math.max(0, Math.min(100, pct)) + '%', background: color }} />
    </div>
  );
}

export function Stat({ value, label, icon, tone = 'brand' }) {
  return (
    <div className="stat">
      <div className={'tile tile-' + tone}>
        <Icon name={icon} size={22} />
      </div>
      <div>
        <b>{value}</b>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Empty({ icon, title, children, actions }) {
  return (
    <div className="empty">
      <div className="tile tile-brand tile-lg">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
      {actions && <div className="empty-actions">{actions}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="loading">
      <span className="spinner" /> Loading…
    </div>
  );
}

export function ErrorBox({ children }) {
  return <div className="notice notice-bad">{children}</div>;
}

export function SectionTitle({ children, hint }) {
  return (
    <div className="section-title">
      <h3>{children}</h3>
      {hint && <span className="mut">{hint}</span>}
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <div className="field">
      {label && <label className="label">{label}</label>}
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function Flags({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="flags">
      {items.map((f, i) => (
        <li key={i}>
          <Icon name="alert" size={15} /> {f}
        </li>
      ))}
    </ul>
  );
}
