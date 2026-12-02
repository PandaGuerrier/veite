import { Image } from 'expo-image';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { photoUrl } from '@/lib/photo-url';

import type { FriendRef } from '../api/friends-api';

export function FriendAvatar({ friend, size = 40 }: { friend: FriendRef; size?: number }) {
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-background-element"
      style={{ width: size, height: size }}>
      {friend.avatarUrl ? (
        <Image source={{ uri: photoUrl(friend.avatarUrl) }} style={{ width: size, height: size }} />
      ) : (
        <ThemedText type="smallBold">{friend.name.slice(0, 1).toUpperCase()}</ThemedText>
      )}
    </View>
  );
}
