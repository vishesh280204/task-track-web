import { useContext } from 'react';
import { AuthContext, AuthContextValue } from '@/contexts/AuthContext';

/**
 * Returns the active authentication state and session actions.
 * Throws if invoked outside <AuthProvider>.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
