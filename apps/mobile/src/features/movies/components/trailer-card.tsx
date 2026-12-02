import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { haptics } from '@/lib/haptics';

type TrailerCardProps = { trailer: { key: string; name: string } };

/** The YouTube thumbnail of the trailer; opens the video in an in-app browser sheet. */
export function TrailerCard({ trailer }: TrailerCardProps) {
  const play = () => {
    haptics.light();
    WebBrowser.openBrowserAsync(`https://www.youtube.com/watch?v=${trailer.key}`, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    }).catch(() => {});
  };

  return (
    <View className="gap-2">
      <ThemedText type="smallBold">Bande-annonce</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Lire la bande-annonce : ${trailer.name}`}
        onPress={play}
        className="aspect-video overflow-hidden rounded-[32px] bg-background-element active:opacity-80">
        <Image
          source={{ uri: `https://i.ytimg.com/vi/${trailer.key}/hqdefault.jpg` }}
          contentFit="cover"
          transition={150}
          style={{ position: 'absolute', inset: 0 }}
        />
        {/* Dims the thumbnail so the play button reads on light frames too. */}
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.3)' }} />
        <View className="flex-1 items-center justify-center">
          <View className="size-16 items-center justify-center rounded-full bg-white">
            <SymbolView name={{ ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={26} tintColor="#000000" />
          </View>
        </View>
      </Pressable>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {trailer.name}
      </ThemedText>
    </View>
  );
}
