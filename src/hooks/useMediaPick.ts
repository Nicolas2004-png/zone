// Elegir una foto o un video de la galería (con los límites de ZONE: video máx. 30 s y 50 MB).
import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { tr } from '@/i18n';

export const MAX_VIDEO_SECONDS = 30;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export type VideoPick = { uri: string; mimeType?: string };

export function useMediaPick() {
  const [image, setImage] = useState<string>();
  const [video, setVideo] = useState<VideoPick>();
  const [notice, setNotice] = useState<string>();

  const pickImage = async () => {
    setNotice(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled && res.assets[0]) {
      setImage(res.assets[0].uri);
      setVideo(undefined);
    }
  };

  const pickVideo = async () => {
    setNotice(undefined);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (a.duration && a.duration > MAX_VIDEO_SECONDS * 1000 + 500) {
      return setNotice(tr('El video dura más de {n} segundos. Elige uno más corto.', { n: MAX_VIDEO_SECONDS }));
    }
    if (a.fileSize && a.fileSize > MAX_VIDEO_BYTES) {
      return setNotice(tr('El video pesa más de 50 MB. Elige uno más corto o de menor calidad.'));
    }
    setVideo({ uri: a.uri, mimeType: a.mimeType });
    setImage(undefined);
  };

  const clear = () => {
    setImage(undefined);
    setVideo(undefined);
  };

  return { image, video, notice, setNotice, pickImage, pickVideo, clear, hasMedia: !!image || !!video };
}
