import { Image } from 'expo-image';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';
import { tmdbImage } from '@/lib/tmdb-image';

type PosterProps = {
  path: string | null;
  title: string;
  size?: 'w185' | 'w342' | 'w500' | 'w780';
  className?: string;
};

export function Poster({ path, title, size = 'w342', className }: PosterProps) {
  const uri = tmdbImage(path, size);

  return (
    <View className={cn('aspect-[2/3] overflow-hidden rounded-[28px] bg-background-element', className)}>
      {uri ? (
        <Image source={{ uri }} contentFit="cover" transition={150} style={{ flex: 1 }} accessibilityLabel={title} />
      ) : (
        <View className="flex-1 items-center justify-center p-2">
          <ThemedText type="small" themeColor="textSecondary" className="text-center">
            {title}
          </ThemedText>
        </View>
      )}
    </View>
  );
}
