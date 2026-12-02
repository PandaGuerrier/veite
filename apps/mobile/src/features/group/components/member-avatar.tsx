import { Image } from 'expo-image';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';
import { photoUrl } from '@/lib/photo-url';

import type { GroupMember } from '../api/group-api';

export function MemberAvatar({ member, size = 40 }: { member: GroupMember; size?: number }) {
  return (
    <View
      style={{ width: size, height: size }}
      className={cn(
        'items-center justify-center overflow-hidden rounded-full bg-background-element',
        !member.connected && 'opacity-40'
      )}>
      {member.avatarUrl ? (
        <Image source={{ uri: photoUrl(member.avatarUrl) }} style={{ width: size, height: size }} />
      ) : (
        <ThemedText type="smallBold">{member.name.slice(0, 1).toUpperCase()}</ThemedText>
      )}
    </View>
  );
}
