// Compartir ZONE, un perfil o una publicación con las apps del teléfono (WhatsApp, Instagram, mensajes…).
import { Share } from 'react-native';
import { WEB_URL } from '@/constants/app';
import { tr } from '@/i18n';

async function send(message: string): Promise<void> {
  try {
    await Share.share({ message });
  } catch {
    // Si el usuario cierra el menú o no hay apps para compartir, no pasa nada.
  }
}

export function shareInvite(username?: string): Promise<void> {
  const who = username ? tr('Mi usuario: @{u}.', { u: username }) + ' ' : '';
  return send(`${tr('Estoy en ZONE, una red social minimalista, gratis y sin anuncios.')} ${who}${tr('Únete aquí:')} ${WEB_URL}`);
}

export function shareProfile(username: string): Promise<void> {
  return send(`${tr('Sígueme en ZONE: @{u}.', { u: username })} ${tr('Descarga la app:')} ${WEB_URL}`);
}

export function sharePost(username: string, description?: string | null): Promise<void> {
  const snippet = description?.trim() ? `“${description.trim().slice(0, 120)}${description.trim().length > 120 ? '…' : ''}”\n` : '';
  return send(`${tr('Mira esta publicación de @{u} en ZONE.', { u: username })}\n${snippet}${tr('Descarga la app:')} ${WEB_URL}`);
}
