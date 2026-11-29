import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import {
  loginUser,
  registerUser,
  fetchUserById,
  getApiBaseUrl,
} from '../services/api';

const STORAGE_TOKEN_KEY = 'spendsignal_token';
const STORAGE_USER_KEY = 'spendsignal_user';

// Add whatever other fields your backend returns.
export type User = {
  _id: string;
  [key: string]: unknown;
};

type RegisterInput = {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  email: string;
};

type AuthContextValue = {
  token: string | null;
  user: User | null;
  /** False until the saved session has been read from secure storage. */
  isReady: boolean;
  isAuthenticated: boolean;
  login: (input: { username: string; password: string }) => Promise<unknown>;
  register: (input: RegisterInput) => Promise<unknown>;
  logout: () => Promise<void>;
  apiBaseUrl: string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Restore the saved session once, on app start (storage is async on mobile).
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          SecureStore.getItemAsync(STORAGE_TOKEN_KEY),
          SecureStore.getItemAsync(STORAGE_USER_KEY),
        ]);
        if (!active) return;
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser) as User);
        }
      } catch {
        // Corrupt or unreadable storage: start logged out.
      } finally {
        if (active) setIsReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const clearSession = useCallback(async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(STORAGE_TOKEN_KEY),
      SecureStore.deleteItemAsync(STORAGE_USER_KEY),
    ]).catch(() => {});
    setToken(null);
    setUser(null);
  }, []);

  // Re-check the saved session against the server.
  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token || !user?._id) return;
      try {
        const res = await fetchUserById(user._id);
        if (active && res.data) {
          setUser(res.data);
          await SecureStore.setItemAsync(STORAGE_USER_KEY, JSON.stringify(res.data));
        }
      } catch (e) {
        const err = e as { status?: number };
        if (active && (err.status === 401 || err.status === 403)) {
          await clearSession();
        }
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [token, user?._id, clearSession]);

  const login = useCallback(async ({ username, password }: { username: string; password: string }) => {
    const res = await loginUser({ username, password });
    const { token: jwtToken, user: loggedInUser } = res.data;
    await Promise.all([
      SecureStore.setItemAsync(STORAGE_TOKEN_KEY, jwtToken),
      SecureStore.setItemAsync(STORAGE_USER_KEY, JSON.stringify(loggedInUser)),
    ]);
    setToken(jwtToken);
    setUser(loggedInUser);
    return res;
  }, []);

  const register = useCallback(
    async ({ firstName, lastName, username, password, email }: RegisterInput) => {
      return registerUser({ firstName, lastName, username, password, email });
    },
    []
  );

  const logout = clearSession;

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isReady,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      apiBaseUrl: getApiBaseUrl(),
    }),
    [token, user, isReady, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}