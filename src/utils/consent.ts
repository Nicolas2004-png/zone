// Aceptación obligatoria de Condiciones de uso y tratamiento de datos.
// Se guarda en el celular. Si algún día cambian los textos de forma importante,
// sube CONSENT_VERSION y a todo el mundo se le volverá a pedir.
export const CONSENT_VERSION = 1;
const KEY = 'zone_consent';

/** ¿El valor guardado corresponde a una aceptación válida de la versión actual? */
export function isConsentValid(raw: string | null | undefined, version = CONSENT_VERSION): boolean {
  if (!raw) return false;
  try {
    const v = JSON.parse(raw) as { version?: number; at?: string };
    return v.version === version && typeof v.at === 'string' && v.at.length > 0;
  } catch {
    return false;
  }
}

export const consent = {
  isAccepted(): boolean {
    try {
      return isConsentValid(globalThis.localStorage?.getItem(KEY));
    } catch {
      return false;
    }
  },
  accept(): void {
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify({ version: CONSENT_VERSION, at: new Date().toISOString() }));
    } catch {
      // si no se puede guardar, se volverá a pedir la próxima vez (no bloquea el uso de esta sesión)
    }
  },
};
