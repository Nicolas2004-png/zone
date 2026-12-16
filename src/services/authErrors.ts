// Traduce los errores de Supabase Auth a mensajes claros en español.
import { isAuthError } from '@supabase/supabase-js';
import { tr } from '@/i18n';

export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    switch (error.code) {
      case 'invalid_credentials':
        return tr('Correo o contraseña incorrectos.');
      case 'email_not_confirmed':
        return tr('Debes verificar tu correo antes de iniciar sesión.');
      case 'user_already_exists':
      case 'email_exists':
        return tr('Ya existe una cuenta con este correo.');
      case 'weak_password':
        return tr('La contraseña es demasiado débil. Usa letras, números y al menos 8 caracteres.');
      case 'same_password':
        return tr('La nueva contraseña debe ser diferente a la actual.');
      case 'otp_expired':
        return tr('El código no es válido o ya expiró. Pide uno nuevo.');
      case 'over_email_send_rate_limit':
      case 'over_request_rate_limit':
        return tr('Demasiados intentos. Espera unos minutos y vuelve a intentarlo.');
      case 'email_address_not_authorized':
        return tr('Este correo todavía no puede recibir emails de ZONE (límite del plan gratuito de Supabase).');
      case 'email_address_invalid':
        return tr('El correo no es válido.');
      case 'signup_disabled':
        return tr('El registro está desactivado temporalmente.');
      case 'session_not_found':
      case 'session_expired':
        return tr('Tu sesión expiró. Inicia sesión de nuevo.');
    }
    if (error.status === 0 || /fetch|network/i.test(error.message)) {
      return tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.');
    }
    return error.message;
  }
  if (error instanceof Error && /fetch|network/i.test(error.message)) {
    return tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.');
  }
  return tr('Ocurrió un error inesperado. Inténtalo de nuevo.');
}
