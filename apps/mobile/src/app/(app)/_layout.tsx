import AppTabs from '@/components/app-tabs';
import { usePushNotifications } from '@/hooks/use-push-notifications';

export default function AppLayout() {
  // Mounted once signed in with a completed profile: only then are pushes worth receiving.
  usePushNotifications();

  return <AppTabs />;
}
