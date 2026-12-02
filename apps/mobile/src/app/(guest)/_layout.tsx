import { Stack } from 'expo-router';

export const unstable_settings = {
  initialRouteName: 'welcome',
};

export default function GuestLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
