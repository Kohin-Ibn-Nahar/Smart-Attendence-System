import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { api } from '../lib/api';
import { closeSocket } from '../lib/socket';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    if (!auth.currentUser) { setProfile(null); return null; }
    try {
      const { user } = await api('/auth/me');
      setProfile(user);
      return user;
    } catch (e) {
      setProfile(null);
      if (e.code === 'ACCOUNT_BLOCKED') { setNotice('Your account has been blocked. Contact an administrator.'); await signOut(auth); }
      return null;
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, async () => { await refresh(); setLoading(false); }), [refresh]);

  const logout = async () => { closeSocket(); await signOut(auth); setProfile(null); };

  return <Ctx.Provider value={{ profile, loading, refresh, logout, notice, setNotice }}>{children}</Ctx.Provider>;
}
