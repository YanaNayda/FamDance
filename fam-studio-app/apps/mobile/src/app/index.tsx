import { Redirect } from 'expo-router';
import { Loading, Screen } from '@/components/ui';
import { needsOnboarding, useAuth } from '@/lib/auth';

/** Sends each person to the right place: sign-in, registration, or their role's home. */
export default function Index() {
  const { session, profile, loading } = useAuth();
  if (loading || (session && !profile)) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (!session || !profile) return <Redirect href="/login" />;
  if (needsOnboarding(profile)) return <Redirect href="/onboarding" />;
  if (profile.role === 'admin') return <Redirect href="/(admin)/schedule" />;
  if (profile.role === 'teacher') return <Redirect href="/(teacher)/classes" />;
  return <Redirect href="/(student)/schedule" />;
}
