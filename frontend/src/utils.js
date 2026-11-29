export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const cx = (...a) => a.filter(Boolean).join(' ');
export const formObj = (form) => Object.fromEntries(new FormData(form));
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const day = (s) => (s || '').slice(0, 10);
export const riskColor = (risk) => (risk >= 60 ? 'var(--bad)' : risk >= 30 ? 'var(--warn)' : 'var(--ok)');
export const scoreColor = (score) => (score >= 60 ? 'var(--bad)' : score >= 30 ? 'var(--warn)' : 'var(--ok)');
