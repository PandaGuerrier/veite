import { Redirect } from 'expo-router';

import { useAuth } from '@/features/auth/providers/auth-provider';

// "/" is the launch URL: it must exist in every auth state, so it only dispatches.
export default function Index() {
  const { status, user } = useAuth();

  if (status !== 'authenticated') return <Redirect href="/welcome" />;
  if (!user.profileCompleted) return <Redirect href="/onboarding" />;
  return <Redirect href={user.tasteCompleted ? '/discover' : '/taste'} />;
}
