import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const UICtx = createContext(null);
export const useUI = () => useContext(UICtx);

/**
 * Global UI services:
 *  notify(msg, isError)  - toast
 *  run(fn)               - run an async action, toast any error
 *  openModal(title, node)/closeModal()
 *  ask(title, opts)      - promise-based text prompt (replaces window.prompt)
 */
export function UIProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const timer = useRef();

  const notify = useCallback((msg, bad) => {
    setToast({ msg, bad, id: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const run = useCallback(
    async (fn) => {
      try {
        return await fn();
      } catch (e) {
        notify(e.message, true);
      }
    },
    [notify]
  );

  const openModal = useCallback((title, content) => setModal({ title, content }), []);
  const ask = useCallback(
    (title, opts = {}) => new Promise((resolve) => setModal({ title, prompt: { ...opts, resolve } })),
    []
  );

  const dismiss = useCallback(() => {
    setModal((m) => {
      if (m?.prompt) m.prompt.resolve(null);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e) => e.key === 'Escape' && dismiss();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, dismiss]);

  return (
    <UICtx.Provider value={{ notify, run, openModal, closeModal: dismiss, ask }}>
      {children}
      {modal && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && dismiss()}>
          <div className="modal" role="dialog" aria-modal="true" aria-label={modal.title}>
            <div className="modal-head">
              <h3>{modal.title}</h3>
              <button className="icon-btn" onClick={dismiss} aria-label="Close">
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="modal-body">
              {modal.prompt ? (
                <PromptBody p={modal.prompt} onDone={(v) => { modal.prompt.resolve(v); setModal(null); }} />
              ) : (
                modal.content
              )}
            </div>
          </div>
        </div>
      )}
      <div className={'toast' + (toast ? ' show' : '') + (toast?.bad ? ' bad' : '')} role="status" aria-live="polite">
        {toast?.msg}
      </div>
    </UICtx.Provider>
  );
}

function PromptBody({ p, onDone }) {
  const [v, setV] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (p.required && !v.trim()) return;
    onDone(v.trim());
  };
  return (
    <form onSubmit={submit}>
      {p.label && <label className="label">{p.label}</label>}
      <textarea className="input" rows={3} autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={p.placeholder || ''} />
      <div className="modal-actions">
        <button type="button" className="btn btn-light btn-sm" onClick={() => onDone(null)}>
          Cancel
        </button>
        <button className="btn btn-dark btn-sm" disabled={p.required && !v.trim()}>
          {p.confirm || 'Submit'}
        </button>
      </div>
    </form>
  );
}
