import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api';
import { Loading } from './components/common';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import PublicPassport from './pages/PublicPassport';
import Shell from './pages/Shell';

export default function App() {
  const passport = window.location.pathname.match(/^\/p\/([a-f0-9]+)$/);
  const [me, setMe] = useState(null);
  const [booting, setBooting] = useState(!!getToken() && !passport);
  const [screen, setScreen] = useState('landing'); // landing | login | signup

  // restore session
  useEffect(() => {
    if (!booting) return;
    api('/me')
      .then(setMe)
      .catch(() => setToken(''))
      .finally(() => setBooting(false));
  }, [booting]);

  const onSuccess = (r) => {
    setToken(r.token);
    setMe(r.user);
    window.history.replaceState(null, '', '/');
  };
  const logout = () => {
    setToken('');
    setMe(null);
    setScreen('landing');
  };

  if (passport) return <PublicPassport token={passport[1]} />;
  if (booting) return <div className="boot"><Loading /></div>;
  if (me) return <Shell me={me} onLogout={logout} />;
  if (screen === 'landing') return <Landing onAuth={setScreen} />;
  return <Auth mode={screen} setMode={setScreen} onSuccess={onSuccess} onBack={() => setScreen('landing')} />;
}
