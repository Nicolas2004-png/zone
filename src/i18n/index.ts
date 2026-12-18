// Traducciones de ZONE (español · inglés · portugués) sin paquetes externos.
// El texto original en ESPAÑOL es la clave:  t('Iniciar sesión')  →  'Log in' / 'Entrar'.
// Si falta una traducción, se muestra el español (nunca se rompe la pantalla).
// Con variables:  t('Hola {name}', { name })
import type { AppLanguage } from '@/types';
import * as account from './dict/account';
import * as chat from './dict/chat';
import * as main from './dict/main';
import * as settings from './dict/settings';
import * as common from './dict/common';
import * as comfort from './dict/comfort';
import * as legal from './dict/legal';

const dicts: Record<'en' | 'pt', Record<string, string>> = {
  en: { ...common.en, ...account.en, ...settings.en, ...main.en, ...chat.en, ...legal.en, ...comfort.en },
  pt: { ...common.pt, ...account.pt, ...settings.pt, ...main.pt, ...chat.pt, ...legal.pt, ...comfort.pt },
};

let current: AppLanguage = 'es';

export function setLanguage(lang: AppLanguage) {
  current = lang;
}
export function getLanguage(): AppLanguage {
  return current;
}
/** Código para fechas: 'es' | 'en' | 'pt'. */
export function dateLocale(): string {
  return current;
}

/** Traduce un texto escrito en español al idioma actual. */
export function tr(text: string, params?: Record<string, string | number>): string {
  let out = current === 'es' ? text : dicts[current][text] ?? text;
  if (params) {
    for (const k of Object.keys(params)) out = out.split(`{${k}}`).join(String(params[k]));
  }
  return out;
}
