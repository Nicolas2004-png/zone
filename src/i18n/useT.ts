import { useSettings } from '@/context/SettingsContext';
import { tr } from './index';

/** Hook para traducir dentro de pantallas y componentes: se actualiza solo al cambiar el idioma. */
export function useT() {
  useSettings(); // suscribe la pantalla al idioma
  return tr;
}
