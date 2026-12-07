// Conexión con tu proyecto de Supabase.
//
// La "publishable key" (o "anon key") está diseñada para ir dentro de la app:
// es pública y la seguridad real la ponen las reglas RLS de la base de datos.
//
// ⚠️ NUNCA pongas aquí la "secret key", la "service_role key" ni la contraseña
// de la base de datos.
//
// También puedes definirlas en un archivo .env (que no se sube a GitHub):
//   EXPO_PUBLIC_SUPABASE_URL=...
//   EXPO_PUBLIC_SUPABASE_KEY=...   (también vale EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_KEY || '';
