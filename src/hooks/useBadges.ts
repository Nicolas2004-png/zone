// Insignias de una persona (por retos). Se actualizan al volver a la pantalla.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { challengeService } from '@/services/challengeService';
import { earned, type BadgeStats } from '@/constants/badges';

export function useBadges(userId: string | undefined, canView = true) {
  const [stats, setStats] = useState<BadgeStats>({ joined: 0, bestLikes: 0 });
  useFocusEffect(
    useCallback(() => {
      let off = false;
      if (!userId || !canView) {
        setStats({ joined: 0, bestLikes: 0 });
        return;
      }
      void challengeService.stats(userId).then((s) => {
        if (!off) setStats(s);
      });
      return () => {
        off = true;
      };
    }, [userId, canView]),
  );
  return { stats, badges: earned(stats) };
}
