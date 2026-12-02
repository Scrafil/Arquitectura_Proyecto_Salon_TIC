import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User } from '@/types';

type AuthContextType = {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isUser: boolean;
  login: (accessToken: string, user: User) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readStoredSession(): { token: string | null; user: User | null } {
  if (typeof localStorage === 'undefined') {
    return { token: null, user: null };
  }

  try {
    const token = localStorage.getItem('tic_token');
    const storedUser = localStorage.getItem('tic_user');
    if (!token || !storedUser) {
      return { token: null, user: null };
    }

    const user = JSON.parse(storedUser) as User;
    if (!user.id || !user.email || !['admin', 'user'].includes(user.role)) {
      throw new Error('Stored session is invalid');
    }
    return { token, user };
  } catch {
    localStorage.removeItem('tic_token');
    localStorage.removeItem('tic_user');
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readStoredSession);

  const login = useCallback((accessToken: string, authUser: User) => {
    localStorage.setItem('tic_token', accessToken);
    localStorage.setItem('tic_user', JSON.stringify(authUser));
    setSession({ token: accessToken, user: authUser });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('tic_token');
    localStorage.removeItem('tic_user');
    setSession({ token: null, user: null });
  }, []);

  const isAuthenticated = !!session.token && !!session.user;
  const isAdmin = isAuthenticated && session.user?.role === 'admin';
  const isUser = isAuthenticated && session.user?.role === 'user';

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        token: session.token,
        isAuthenticated,
        isAdmin,
        isUser,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
