import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { useAuth, type Role } from '../lib/auth';

/** Keeps users out of another role's screens. Real enforcement is RLS in Supabase. */
export function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const { loading, profile } = useAuth();
  if (loading) return null;
  if (!profile || profile.role !== role) return <Redirect href="/" />;
  return <>{children}</>;
}
