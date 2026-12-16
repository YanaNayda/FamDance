import { Redirect } from 'expo-router';
import { useAuth } from '../lib/auth';

/** Entry point: send the user to login, onboarding or their role's app. */
export default function Index() {
  const { loading, profile } = useAuth();
  if (loading) return null;
  if (!profile) return <Redirect href="/auth/login" />;
  if (!profile.rulesAcceptedAt) return <Redirect href="/auth/rules" />;
  return <Redirect href={`/${profile.role}`} />;
}
