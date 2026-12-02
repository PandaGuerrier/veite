import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { errorMessage } from '@/lib/error-message';
import { haptics } from '@/lib/haptics';

import { moviesApi, type MediaType } from '../api/movies-api';
import { RatingStars } from '../components/rating-stars';

/** Opened after a "Déjà vu" swipe: the title is already marked watched, rating it is optional. */
export default function RateScreen() {
  const params = useLocalSearchParams<{
    mediaType: MediaType;
    id: string;
    title?: string;
  }>();
  const { token } = useAuth();
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!token) return;
    setSaving(true);
    try {
      await moviesApi.save(token, params.mediaType === 'tv' ? 'tv' : 'movie', Number(params.id), {
        status: 'watched',
        rating,
        review: review.trim() || null,
      });
      haptics.success();
      router.back();
    } catch (e) {
      haptics.error();
      Alert.alert(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    // No flex-1 / ScrollView: a fitToContents form sheet sizes itself from this view, flex collapses it to nothing.
    <ThemedView className="gap-5 p-6 pb-10">
      <View className="gap-1">
        <ThemedText className="text-[24px] leading-[30px] font-semibold">T&apos;en as pensé quoi ?</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {params.title ? `${params.title} est dans tes films vus.` : 'Ajouté à tes films vus.'} Note-le si tu veux.
        </ThemedText>
      </View>

      <RatingStars value={rating} onChange={setRating} />

      <TextField
        label="Ton avis (optionnel)"
        placeholder="Ce qui t'a marqué, sans spoiler…"
        value={review}
        onChangeText={setReview}
        multiline
        maxLength={1000}
        className="min-h-24"
      />

      <View className="gap-3">
        <Button title="Enregistrer" loading={saving} disabled={!rating && !review.trim()} onPress={save} />
        <Button title="Plus tard" variant="ghost" onPress={() => router.back()} />
      </View>
    </ThemedView>
  );
}
