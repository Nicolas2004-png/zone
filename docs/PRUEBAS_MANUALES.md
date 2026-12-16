# Lista de pruebas manuales de ZONE

Se hace con **dos cuentas** (A y B) en dos teléfonos, o con una cuenta en el teléfono y otra en el navegador. Marca cada punto. Hazla completa antes de publicar y cada vez que cambie algo grande.

## Pruebas automáticas (en el PC)
`npm test` → deben pasar todas. Y `npx tsc --noEmit` → sin errores.
En Supabase (SQL Editor): ejecutar las pruebas de `supabase/tests/` (cada una termina en `PRUEBAS OK`) y `012_auditoria_seguridad.sql` (`AUDITORIA OK`).

## 1. Cuenta
- [ ] Crear cuenta con correo nuevo: llega el código de **ZONE** (diseño negro y verde), se verifica y se completa el perfil.
- [ ] Cerrar sesión y volver a entrar.
- [ ] "¿Olvidaste tu contraseña?": llega el código, se cambia la contraseña y se entra con la nueva.
- [ ] Editar perfil: nombre, usuario (uno ocupado debe rechazarse), bio y foto.

## 2. Publicaciones
- [ ] Publicar texto, foto y video corto. Un video de más de 30 s se rechaza.
- [ ] Doble toque en una foto da me gusta; el corazón rebota.
- [ ] Comentar, dar me gusta a un comentario, borrar un comentario propio.
- [ ] Guardar una publicación y verla en Guardados.
- [ ] Borrar una publicación propia.
- [ ] Publicación "solo seguidores": B no la ve si no sigue a A.

## 3. Personas
- [ ] Buscar a B por nombre y por @usuario.
- [ ] Seguir / dejar de seguir; los contadores se actualizan.
- [ ] Cuenta privada: B solicita seguir, A acepta o rechaza (también desde Notificaciones).
- [ ] Bloquear a B: no se ven perfiles ni se pueden escribir. Desbloquear desde Configuración.
- [ ] Seguidores y Siguiendo se abren desde el perfil.

## 4. Mensajes
- [ ] Chat directo en tiempo real, con "escribiendo…" y ✓ / ✓✓ (verde al leer).
- [ ] Enviar foto, video corto y nota de voz; la nota se reproduce y se detiene al terminar.
- [ ] Borrar un mensaje propio.
- [ ] Crear un grupo, cambiar nombre, añadir y quitar personas, hacer administrador, salir.
- [ ] Silenciar un chat: aparece la campanita tachada y no llegan avisos.
- [ ] Con "Confirmaciones de lectura" apagado en B, A no ve ✓✓ verde.
- [ ] Con "Mostrar estado en línea" apagado en B, A no ve "En línea".

## 5. Notificaciones
- [ ] Seguidor nuevo, me gusta, comentario y mensaje generan aviso; la campana muestra el número.
- [ ] Tocar un aviso abre el lugar correcto y lo marca como leído.
- [ ] Apagar un tipo en Configuración → Notificaciones evita avisos nuevos de ese tipo.

## 6. Configuración
- [ ] Idioma: español, inglés y portugués cambian toda la app al instante.
- [ ] Tamaño del texto: pequeño, normal y grande no cortan textos ni botones.
- [ ] Reducir animaciones desactiva rebotes y transiciones.
- [ ] Reportar una publicación, una persona y una conversación.
- [ ] Eliminar cuenta (con una cuenta de prueba): se borra todo y no se puede volver a entrar.

## 7. Casos límite
- [ ] Sin internet: los errores son claros y la app no se cierra.
- [ ] Rotar o minimizar la app durante una subida de video.
- [ ] Texto muy largo en una publicación, comentario y mensaje.
- [ ] Cuenta nueva sin contenido: las pantallas vacías se ven bien (feed, mensajes, notificaciones, guardados).

Anota cada fallo con: pantalla, qué hiciste, qué esperabas y qué pasó.
