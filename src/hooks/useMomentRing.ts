// ¿Esta persona tiene Momentos Únicos activos que yo pueda ver? (para el aro de la foto de perfil)
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { momentService } from '@/services/momentService';

export type MomentRing = { count: number; unseen: number } | null;

export function useMomentRing(profileId: string | undefined, canView = true): MomentRing {
  const [ring, setRing] = useState<MomentRing>(null);
  useFocusEffect(
    useCallback(() => {
      let off = false;
      if (!profileId || !canView) {
        setRing(null);
        return;
      }
      void momentService.ofAuthor(profileId).then((r) => {
        if (off) return;
        setRing(r.ok && r.data.length > 0 ? { count: r.data.length, unseen: r.data.filter((m) => !m.viewed).length } : null);
      });
      return () => {
        off = true;
      };
    }, [profileId, canView]),
  );
  return ring;
}
