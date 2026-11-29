import { useQueryClient } from '@tanstack/react-query';
import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  fetchCurrentUser,
  loginRequest,
  refreshTokensRequest,
  registerRequest,
} from '@/api/auth';
import {
  registerAccessTokenProvider,
  registerTokenRefreshHandler,
} from '@/api/client';
import {
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '@/lib/authStorage';
import {
  AuthResult,
  AuthTokens,
  LoginInput,
  PublicUser,
  RegisterInput,
} from '@/types/auth.types';

export interface AuthContextValue {
  user: PublicUser | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isManager: boolean;
  login: (input: LoginInput) => Promise<PublicUser>;
  register: (input: RegisterInput) => Promise<PublicUser>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: React.ReactNode;
  initialUser?: PublicUser | null;
  initialTokens?: AuthTokens | null;
}

export function AuthProvider({
  children,
  initialUser,
  initialTokens,
}: AuthProviderProps) {
  const queryClient = useQueryClient();

  const resolvedInitialTokens = useMemo(
    () => (initialTokens !== undefined ? initialTokens : getStoredTokens()),
    [initialTokens]
  );

  const [user, setUser] = useState<PublicUser | null>(initialUser ?? null);
  const [tokens, setTokens] = useState<AuthTokens | null>(resolvedInitialTokens);
  const [isLoading, setIsLoading] = useState<boolean>(
    () => initialUser === undefined && Boolean(resolvedInitialTokens)
  );

  const tokensRef = useRef<AuthTokens | null>(resolvedInitialTokens);
  tokensRef.current = tokens;

  const clearSession = useCallback(() => {
    tokensRef.current = null;
    clearStoredTokens();
    setTokens(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const applySession = useCallback((result: AuthResult): PublicUser => {
    tokensRef.current = result.tokens;
    setStoredTokens(result.tokens);
    setTokens(result.tokens);
    setUser(result.user);
    return result.user;
  }, []);

  // Register Axios Bearer & single-flight refresh callbacks synchronously during mount.
  useEffect(() => {
    registerAccessTokenProvider(() => tokensRef.current?.accessToken ?? null);

    registerTokenRefreshHandler(async () => {
      const currentRefreshToken = tokensRef.current?.refreshToken;
      if (!currentRefreshToken) {
        clearSession();
        return null;
      }

      try {
        const refreshed = await refreshTokensRequest(currentRefreshToken);
        applySession(refreshed);
        return refreshed.tokens.accessToken;
      } catch {
        clearSession();
        return null;
      }
    });

    return () => {
      registerAccessTokenProvider(null);
      registerTokenRefreshHandler(null);
    };
  }, [applySession, clearSession]);

  // Restore session from stored JWTs via /api/auth/me on startup.
  useEffect(() => {
    if (initialUser !== undefined) {
      setIsLoading(false);
      return;
    }

    if (!tokensRef.current) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    fetchCurrentUser()
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearSession();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession, initialUser]);

  const login = useCallback(
    async (input: LoginInput): Promise<PublicUser> => {
      const result = await loginRequest(input);
      queryClient.clear();
      return applySession(result);
    },
    [applySession, queryClient]
  );

  const register = useCallback(
    async (input: RegisterInput): Promise<PublicUser> => {
      const result = await registerRequest(input);
      queryClient.clear();
      return applySession(result);
    },
    [applySession, queryClient]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      tokens,
      isAuthenticated: Boolean(user && tokens),
      isLoading,
      isManager: user?.role === 'manager',
      login,
      register,
      logout,
    }),
    [isLoading, login, logout, register, tokens, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
