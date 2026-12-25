import { createContext, useContext, useState } from 'react';
import { authApi, getStoredAuth, setStoredAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredAuth());

  async function login(email, password) {
    const data = await authApi.login(email, password);
    setStoredAuth(data);
    setUser(data);
    return data;
  }

  async function register(name, email, password) {
    const data = await authApi.register(name, email, password);
    setStoredAuth(data);
    setUser(data);
    return data;
  }

  function logout() {
    setStoredAuth(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

