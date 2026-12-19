// Servicio de autenticación: único lugar de la app que habla con Supabase Auth.
// La verificación de correo y la recuperación de contraseña usan un CÓDIGO
// de 6 dígitos enviado por correo (funciona en Expo Go sin enlaces especiales).
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { authErrorMessage } from './authErrors';
import { pushService } from './pushService';
import { tr } from '@/i18n';

export type Result = { ok: true } | { ok: false; error: string; code?: string };

const notConfigured = (): Result => ({
  ok: false,
  error: tr('ZONE todavía no está conectada a Supabase. Falta poner la URL y la clave del proyecto.'),
});

async function run(fn: () => Promise<{ error: unknown }>): Promise<Result> {
  if (!isSupabaseConfigured) return notConfigured();
  try {
    const { error } = await fn();
    if (error) {
      const code = (error as { code?: string }).code;
      return { ok: false, error: authErrorMessage(error), code };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: authErrorMessage(e) };
  }
}

const clean = (email: string) => email.trim().toLowerCase();

export const authService = {
  /** Crea la cuenta y envía el código de verificación al correo. */
  async signUp(params: { email: string; password: string; username: string; displayName: string }): Promise<Result> {
    if (!isSupabaseConfigured) return notConfigured();
    try {
      const { data, error } = await supabase.auth.signUp({
        email: clean(params.email),
        password: params.password,
        options: {
          data: { username: params.username.trim(), display_name: params.displayName.trim() },
        },
      });
      if (error) return { ok: false, error: authErrorMessage(error), code: error.code };
      // Si el correo ya estaba registrado, Supabase responde sin "identities" (por privacidad).
      if (data.user && data.user.identities?.length === 0) {
        return { ok: false, error: tr('Ya existe una cuenta con este correo.'), code: 'user_already_exists' };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: authErrorMessage(e) };
    }
  },

  /** Confirma el correo con el código recibido. Si es correcto, inicia la sesión. */
  verifySignupCode(email: string, code: string) {
    return run(() => supabase.auth.verifyOtp({ email: clean(email), token: code.trim(), type: 'email' }));
  },

  resendSignupCode(email: string) {
    return run(() => supabase.auth.resend({ type: 'signup', email: clean(email) }));
  },

  signIn(email: string, password: string) {
    return run(() => supabase.auth.signInWithPassword({ email: clean(email), password }));
  },

  async signOut() {
    await pushService.unregister(); // antes de cerrar sesión, mientras aún hay permiso
    return run(() => supabase.auth.signOut());
  },

  /** Envía un código para restablecer la contraseña. */
  sendPasswordReset(email: string) {
    return run(() => supabase.auth.resetPasswordForEmail(clean(email)));
  },

  /** Valida el código de recuperación (inicia una sesión temporal) y guarda la nueva contraseña. */
  async resetPasswordWithCode(email: string, code: string, newPassword: string): Promise<Result> {
    const verified = await run(() => supabase.auth.verifyOtp({ email: clean(email), token: code.trim(), type: 'recovery' }));
    if (!verified.ok) return verified;
    return run(() => supabase.auth.updateUser({ password: newPassword }));
  },

  /** Cambia la contraseña comprobando primero la actual. */
  async changePassword(email: string, currentPassword: string, newPassword: string): Promise<Result> {
    const check = await run(() => supabase.auth.signInWithPassword({ email: clean(email), password: currentPassword }));
    if (!check.ok) {
      return check.code === 'invalid_credentials' ? { ok: false, error: tr('La contraseña actual no es correcta.') } : check;
    }
    return run(() => supabase.auth.updateUser({ password: newPassword }));
  },
};
