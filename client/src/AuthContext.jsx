import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

// React Context lets any component read the logged-in user without passing props down by hand.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "checking" is true while we ask the server whether a saved token is still valid.
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then(setUser)
      .catch(() => setToken(null)) // token expired or account removed
      .finally(() => setChecking(false));
  }, []);

  // Used by both the login and the register page: the server answers with { token, user }.
  function saveLogin(data) {
    setToken(data.token);
    setUser(data.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, checking, saveLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
