// Verificación de cuentas (Z azul). Los valores deben coincidir con la migración 013.
import type { Ionicons } from '@expo/vector-icons';
import type { VerificationCategory } from '@/types';

export const VERIFICATION_CATEGORIES: { value: VerificationCategory; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'creator', label: 'Creador de contenido', icon: 'videocam-outline' },
  { value: 'actor', label: 'Actor o actriz', icon: 'film-outline' },
  { value: 'artist', label: 'Artista o músico', icon: 'musical-notes-outline' },
  { value: 'athlete', label: 'Deportista', icon: 'trophy-outline' },
  { value: 'journalist', label: 'Periodista o medio', icon: 'newspaper-outline' },
  { value: 'other', label: 'Otro', icon: 'sparkles-outline' },
];

export const MAX_LINKS = 5;
export const MIN_REASON = 10;
export const MAX_REASON = 500;

/** Enlace aceptable: https://dominio.tld/… sin espacios (el servidor lo vuelve a comprobar). */
export function isValidLink(link: string): boolean {
  const l = link.trim();
  return l.length <= 300 && /^https:\/\/[^\s/]+\.[^\s/]+[^\s]*$/i.test(l);
}

/** ¿Se puede enviar el formulario? Devuelve la lista de enlaces limpios si es válido. */
export function cleanRequest(links: string[], reason: string): { links: string[]; ok: boolean } {
  const clean = [...new Set(links.map((l) => l.trim()).filter(Boolean))];
  const ok =
    clean.length >= 1 &&
    clean.length <= MAX_LINKS &&
    clean.every(isValidLink) &&
    reason.trim().length >= MIN_REASON &&
    reason.trim().length <= MAX_REASON;
  return { links: clean, ok };
}
