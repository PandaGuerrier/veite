import { router } from 'expo-router';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** From the account: both imports open the full-screen Letterboxd experience. */
export function LetterboxdImport() {
  return (
    <Card
      title="Importer depuis Letterboxd"
      description="Tes films vus et tes notes arrivent dans Moviess, et le swipe ne te les propose plus.">
      <Button
        title="Import express avec mon pseudo"
        onPress={() => router.push('/letterboxd?mode=profile')}
      />
      <Button
        title="Tout mon historique et ma watchlist"
        variant="secondary"
        onPress={() => router.push('/letterboxd')}
      />
    </Card>
  );
}
