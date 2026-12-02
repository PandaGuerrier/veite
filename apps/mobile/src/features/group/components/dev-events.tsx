import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import type { DeckCard } from '@/features/movies/api/movies-api';

import type { GroupMember, Room } from '../api/group-api';
import { MatchOverlay } from './match-overlay';

/** Pretend friends, so the overlay has avatars on both sides even when testing alone. */
const FAKE_MEMBERS: GroupMember[] = ['Léa', 'Hugo', 'Inès', 'Malik'].map((name, index) => ({
  id: `dev-${index}`,
  name,
  avatarUrl: null,
  host: false,
  connected: true,
  moods: [],
  ready: true,
  answered: 0,
}));

type Replay = { unanimous: boolean } | null;

/**
 * Development only: replays the room's moments locally (nothing is sent to the server),
 * to tune them without gathering people. A real solo round matches on the first "Oui".
 */
export function DevEvents({ room, cards }: { room: Room; cards: DeckCard[] }) {
  const [open, setOpen] = useState(false);
  const [replay, setReplay] = useState<Replay>(null);
  const winner = cards[0] ?? room.result?.winner ?? room.result?.ranking[0]?.card ?? null;

  const play = (unanimous: boolean) => {
    if (!winner) {
      Alert.alert('Dev', 'Pas encore de titre : lance la partie et choisis une humeur.');
      return;
    }
    setOpen(false);
    setReplay({ unanimous });
  };

  return (
    <>
      <View style={{ position: 'absolute', left: 16, bottom: 32, zIndex: 20, alignItems: 'flex-start', gap: 8 }}>
        {open && (
          <View style={{ gap: 8 }}>
            <DevButton label="Match (unanimité)" onPress={() => play(true)} />
            <DevButton label="Choix sans unanimité" onPress={() => play(false)} />
          </View>
        )}
        <DevButton label={open ? 'Fermer' : 'Événements (dev)'} onPress={() => setOpen(!open)} />
      </View>

      {replay && winner && (
        <MatchOverlay
          winner={winner}
          unanimous={replay.unanimous}
          members={[...room.members, ...FAKE_MEMBERS]}
          onDismiss={() => setReplay(null)}
          onOpen={() => setReplay(null)}
        />
      )}
    </>
  );
}

function DevButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="rounded-full px-4 py-2 active:opacity-70"
      style={{ backgroundColor: 'rgba(139,92,246,0.9)' }}>
      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
