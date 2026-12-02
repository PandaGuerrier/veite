import * as ImagePicker from 'expo-image-picker';

import type { AvatarFile } from '../api/account-api';

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.7,
};

// Null when the user cancels or denies access: nothing to upload, nothing to report.
export async function pickAvatar(source: 'library' | 'camera'): Promise<AvatarFile | null> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error("Autorise l'accès à l'appareil photo dans les réglages.");
  }

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  if (result.canceled) return null;

  const asset = result.assets[0];
  // The cropped output is a JPEG unless the source was a PNG; the API only takes jpg/png/webp.
  const type = asset.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
  return { uri: asset.uri, type, name: type === 'image/png' ? 'avatar.png' : 'avatar.jpg' };
}
