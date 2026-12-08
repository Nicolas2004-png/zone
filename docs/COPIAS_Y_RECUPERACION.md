# Copias de seguridad y recuperación (plan gratuito de Supabase)

## Qué está protegido y dónde vive cada cosa
| Qué | Dónde | Cómo se recupera |
|---|---|---|
| Código de la app | GitHub (`Nicolas2004-png/zone`) | `git clone` |
| Estructura de la base de datos (tablas, reglas, funciones) | `supabase/migrations/001…008` en GitHub | Ejecutar las migraciones en orden en un proyecto nuevo |
| Datos (usuarios, publicaciones, mensajes…) | Base de datos de Supabase | Copia manual (ver abajo) |
| Archivos (fotos, videos) | Supabase Storage (`avatars`, `posts`, `chat`) | Copia manual desde el panel |
| Secretos (contraseña de la BD, claves) | Solo tú (gestor de contraseñas) | Nunca en GitHub ni en el chat |

## Importante del plan gratuito
- Las copias automáticas diarias son una función de pago; verifica en **Database → Backups** qué ofrece tu plan hoy.
- El proyecto **se pausa tras 7 días sin actividad**. Los datos se conservan; se reactiva con el botón **Restore** del panel. Mientras haya usuarios, no se pausa.
- Límites: base de datos 500 MB, archivos 1 GB (50 MB por archivo). Si se llena, la app deja de guardar: vigílalo en **Settings → Usage**.

## Copia manual de los datos (recomendada antes de cambios grandes y cada cierto tiempo)
1. **Tablas**: Supabase → **Table Editor** → elige la tabla → **Export → CSV**. Hazlo al menos para `profiles`, `posts`, `comments`, `messages`.
2. **Todo de una vez** (opcional, avanzado): con la CLI de Supabase y la cadena de conexión de **Connect → Direct** puedes ejecutar `supabase db dump -f copia.sql`. La contraseña de la base de datos la escribes TÚ en tu PC; nunca se la compartas a nadie.
3. **Archivos**: Supabase → **Storage** → descarga lo importante de cada bucket.
4. Guarda las copias fuera del repositorio (no las subas a GitHub: contienen datos personales).

## Cómo reconstruir el proyecto desde cero
1. Crear un proyecto nuevo en Supabase (con *Enable RLS on new tables* activado y *Grant API access* desactivado, como en `SUPABASE_CONFIGURACION.md`).
2. Ejecutar en el SQL Editor, **en orden**, `001` a `008` de `supabase/migrations/`.
3. Configurar el correo (SMTP) y las plantillas de código según `SUPABASE_CONFIGURACION.md`.
4. Poner la URL y la clave pública del proyecto nuevo en `.env.local`.
5. Importar los CSV si se necesitan los datos (los usuarios deben registrarse de nuevo: las contraseñas no se exportan).

## Rotación de claves
Si alguna clave **secreta** (service_role/secret, contraseña de la BD o contraseña de aplicación de Gmail) se comparte por error: cámbiala de inmediato en su panel. La clave pública (publishable) sí puede estar en la app.

## Pruebas de seguridad
Cada migración tiene su prueba en `supabase/tests/`. Tras cualquier cambio en la base de datos, vuelve a ejecutarlas todas: deben terminar con `PRUEBAS OK (todo revertido)`.
