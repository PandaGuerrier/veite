import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { SheetGrabber } from '@/components/ui/sheet-grabber';
import { moviesApi, type TitleDetails, type TitleSummary } from '@/features/movies/api/movies-api';
import { TitleOverview } from '@/features/movies/components/title-overview';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/error-message';

/** The full page of an evaluated title (synopsis, trailer) in a sheet, read-only: no library actions. */
export function SampleDetailsSheet({
  title,
  token,
  onClose,
}: {
  title: TitleSummary | null;
  token: string;
  onClose: () => void;
}) {
  return (
    <Modal visible={!!title} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {title && <Details title={title} token={token} onClose={onClose} />}
    </Modal>
  );
}

function Details({ title, token, onClose }: { title: TitleSummary; token: string; onClose: () => void }) {
  const theme = useTheme();
  const [details, setDetails] = useState<TitleDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    moviesApi
      .title(token, title.mediaType, title.tmdbId)
      .then(({ data }) => setDetails(data))
      .catch((e) => setError(errorMessage(e)));
  }, [token, title.mediaType, title.tmdbId]);

  return (
    <ThemedView className="flex-1">
      <ScrollView contentContainerClassName="gap-6 p-6">
        {details ? (
          <TitleOverview title={details} />
        ) : error ? (
          <ThemedText type="small" themeColor="textSecondary">
            {error}
          </ThemedText>
        ) : (
          <ActivityIndicator color={theme.text} />
        )}
        <Button title="Fermer" variant="secondary" onPress={onClose} />
      </ScrollView>
      {/* Over the page, so the film's backdrop starts right at the top of the sheet. */}
      <View pointerEvents="none" className="absolute inset-x-0 top-0">
        <SheetGrabber />
      </View>
    </ThemedView>
  );
}
