import { router } from 'expo-router';
import { Platform } from 'react-native';

import { UpdateRequired } from '../components/update-required';

/** Development only: the blocking update screen, opened from the account to check its look. */
export default function UpdatePreviewScreen() {
  return (
    <UpdateRequired
      storeUrl={Platform.OS === 'ios' ? 'https://apps.apple.com/search?term=moviess' : 'https://play.google.com/store'}
      onClose={() => router.back()}
    />
  );
}
