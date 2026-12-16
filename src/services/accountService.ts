// Eliminación de cuenta. Orden: confirmar contraseña → borrar archivos → borrar cuenta (servidor).
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { tr } from '@/i18n';

export type DeleteResult = { ok: true } | { ok: false; error: string };

/** Borra todos los archivos bajo `prefix` en un bucket (recorre subcarpetas). */
async function removeFolder(bucket: string, prefix: string): Promise<void> {
  const store = supabase.storage.from(bucket);
  const { data } = await store.list(prefix, { limit: 1000 });
  if (!data?.length) return;
  const files: string[] = [];
  for (const item of data) {
    const path = `${prefix}/${item.name}`;
    if (item.id) files.push(path);
    else await removeFolder(bucket, path); // carpeta
  }
  if (files.length) await store.remove(files);
}

export const accountService = {
  async deleteAccount(email: string, password: string): Promise<DeleteResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };

    // 1. Confirmar que es el dueño (vuelve a pedir la contraseña)
    const { data: auth, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError || !auth.user) return { ok: false, error: tr('La contraseña no es correcta.') };
    const uid = auth.user.id;

    try {
      // 2. Borrar sus archivos (avatar, publicaciones y chats)
      await removeFolder('avatars', uid);
      await removeFolder('posts', uid);
      const { data: convs } = await supabase.from('conversation_participants').select('conversation_id').eq('user_id', uid);
      for (const c of convs ?? []) await removeFolder('chat', `${c.conversation_id}/${uid}`);

      // 3. Borrar la cuenta y todos sus datos (función segura del servidor)
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw error;
    } catch {
      return { ok: false, error: tr('No se pudo eliminar la cuenta. Inténtalo de nuevo.') };
    }

    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    return { ok: true };
  },
};
