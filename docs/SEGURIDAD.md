# Seguridad de ZONE

Resumen de cómo se protege la app y qué queda pendiente. Se revisa en la Fase 11.4 y de nuevo antes de publicar (Fase 13).

## Qué está protegido

| Área | Cómo |
|---|---|
| Llaves | La app solo usa la **publishable key** (pública por diseño). La *secret key*, la *service_role key*, la contraseña de la base de datos y la contraseña de aplicación de Gmail **no están en el código ni en GitHub**. `.env` está en `.gitignore`. |
| Acceso a datos | **RLS** (reglas por fila) activo en todas las tablas. Un visitante sin sesión (`anon`) no tiene permisos sobre ninguna tabla. |
| Escrituras | La app lee tablas, pero **escribe solo mediante funciones del servidor** (seguir, bloquear, enviar mensajes, reportar, presencia…). Permisos mínimos por columna donde hay edición directa (perfil, publicaciones, comentarios). |
| Datos protegidos | Insignia de verificado, contadores y presencia no se pueden editar a mano. Las notificaciones solo las crean triggers del servidor. |
| Funciones | Todas las `SECURITY DEFINER` fijan `search_path`, y las internas no son ejecutables por visitantes. |
| Privacidad | Cuentas privadas, bloqueos, quién puede escribirte, estado en línea y confirmaciones de lectura se aplican **en el servidor**. |
| Archivos | Buckets con límite de tamaño y tipos permitidos. Cada persona solo sube a su propia carpeta. Los archivos del chat están en un bucket **privado** con enlaces temporales de 1 hora. |
| Cuenta | Eliminar la cuenta pide la contraseña, borra archivos y datos. Códigos de verificación de 6 dígitos por correo. |
| Abuso | Reportes limitados a 20 por día; mensajes y textos con longitud máxima; videos de máx. 30 s / 50 MB. |

## Cómo comprobarlo

1. Ejecuta las migraciones `supabase/migrations/001` a `011` en orden.
2. Ejecuta las pruebas de `supabase/tests/` (cada una termina con `PRUEBAS OK (todo revertido)`).
3. Ejecuta `supabase/tests/012_auditoria_seguridad.sql`: revisa el proyecto **en vivo** y debe terminar con `AUDITORIA OK`.

## Limitaciones conocidas (aceptadas por ahora)

- Los buckets `avatars` y `posts` son públicos: quien tenga la URL exacta de una foto de una publicación "solo seguidores" podría verla. Las URL no se pueden adivinar, pero sí compartir.
- Quien consulte la base directamente puede ver `last_read_at` y `muted` de los miembros de sus propios chats (la app no los muestra; lo "visible" respeta los ajustes).
- No hay copias de seguridad automáticas en el plan gratuito (ver `COPIAS_Y_RECUPERACION.md`).
- Los videos no se comprimen en el teléfono.
- No hay detección automática de contenido ofensivo: solo reportes de personas.

## Antes de publicar (Fase 13)

- Texto legal: Términos y Política de Privacidad.
- Correo de soporte real.
- SMTP propio con límites adecuados (Gmail tiene tope diario).
- Revisar en Supabase: *Authentication → Rate limits* y *Attack protection (CAPTCHA)* si se abre al público.
- Rotar cualquier llave que haya podido quedar expuesta.
