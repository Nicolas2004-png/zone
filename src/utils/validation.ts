// Validaciones de formularios. Devuelven un mensaje de error o undefined si es válido.
// Las mismas reglas se aplicarán también en la base de datos (Fase 6).

export const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Escribe tu correo electrónico';
  if (!EMAIL_REGEX.test(v)) return 'El correo no es válido';
}

export function validatePassword(value: string): string | undefined {
  if (!value) return 'Escribe una contraseña';
  if (value.length < 8) return 'Mínimo 8 caracteres';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Debe tener letras y números';
}

export function validateLoginPassword(value: string): string | undefined {
  if (!value) return 'Escribe tu contraseña';
}

export function validatePasswordMatch(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Repite la contraseña';
  if (password !== confirm) return 'Las contraseñas no coinciden';
}

export function validateUsername(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Elige un nombre de usuario';
  if (v.length < 3) return 'Mínimo 3 caracteres';
  if (v.length > 30) return 'Máximo 30 caracteres';
  if (!USERNAME_REGEX.test(v)) return 'Solo minúsculas, números, punto y guion bajo';
}

export function validateDisplayName(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Escribe tu nombre';
  if (v.length > 50) return 'Máximo 50 caracteres';
}

/** Convierte lo que escribe el usuario en un username válido mientras teclea. */
export function normalizeUsername(value: string): string {
  return value.toLowerCase().replace(/\s/g, '').replace(/[^a-z0-9._]/g, '');
}
