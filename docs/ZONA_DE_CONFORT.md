# Zona de confort — diseño (aprobado)

## Idea
Una pestaña nueva de ZONE para compartir ideas y arte de todo tipo. Lo que se publica ahí **también aparece en el feed normal** (es la misma publicación, solo que "etiquetada" con una categoría).

## Cómo funciona (la decisión de diseño clave)
No creamos una segunda red. Una publicación puede tener una **categoría de Zona de confort** (opcional):
- Sin categoría → publicación normal (solo feed).
- Con categoría → sale en el feed **y** en la pestaña Zona de confort.

Ventajas: reutiliza likes, comentarios, guardados, reportes, privacidad y seguridad que ya existen y están probados.

## Categorías (primera versión)
Dibujo y pintura · Fotografía · Escritura · Música · Manualidades · Ideas · Otro

- Dibujo, fotografía, manualidades: foto o video (ya soportado).
- Escritura e ideas: publicación de texto (ya soportado).
- Música: necesita publicaciones de **audio** (nuevo tipo de archivo). Se puede dejar para una 2.ª etapa.

## Lo que verá el usuario
1. **Pestaña "Zona"** en la barra inferior: Inicio · Zona · Crear · Mensajes · Perfil. Explorar sigue disponible desde la lupa del Inicio y desde el menú lateral.
2. **Feed propio, con color:** cada categoría tiene su color (Dibujo rosa, Fotografía azul, Escritura ámbar, Manualidades violeta, Ideas turquesa, Otro verde). Las tarjetas son más grandes, redondeadas y teñidas con el color de su categoría. En escritura e ideas el texto es la obra, en letra grande.
3. **Chips de categoría** arriba para filtrar ("Todo", "Dibujo y pintura"...).
4. **Botón "+ Compartir"** abre una pantalla aparte, "Nueva obra": se elige la categoría en tarjetas de color, se agrega texto/foto/video, se elige quién la ve y se declara que la obra es propia o con permiso. La obra también aparece en el feed de Inicio con una etiqueta de su color.
5. **Crear** (publicación normal) no cambia.
6. **Menú lateral** (icono de hamburguesa en el Inicio): Explorar, Notificaciones, Configuración, Ayuda y soporte, Acerca de ZONE, y acceso al perfil.

## Cambios técnicos
- **Base de datos (migración 012):** columna `comfort_category` en `posts` (valores permitidos con `check`), índice por categoría y fecha. Se actualizan las funciones que crean y listan publicaciones. Sin dato falso: todo lo existente queda como "sin categoría".
- **App:** nueva pantalla `app/(tabs)/comfort.tsx`, selector de categoría en `create.tsx`, etiqueta en `PostCard`, textos en el sistema de idiomas (español/inglés), pruebas.
- **Seguridad:** la categoría pasa por las mismas reglas (RLS) que la publicación; la validación de valores se hace en la base de datos, no solo en la app.

## Fases
- Z.1 Base de datos + pruebas SQL ✅
- Z.2 Compartir en Zona + etiqueta en tarjetas ✅
- Z.3 Pestaña Zona (feed con color), pantalla Nueva obra y menú lateral ✅
- Z.4 Idiomas y pruebas automáticas ✅ (incluidos en cada fase)
- Z.5 (opcional) Publicaciones de audio para la categoría Música
- Z.6 Aviso de versión nueva dentro de la app
- Luego: compilar APK nuevo, subir release, promoción.

## Decisiones aprobadas
1. **Menú lateral (hamburguesa)** para no apretar la barra inferior. Barra: Inicio · Zona · Crear · Mensajes · Perfil. Menú lateral: Explorar, Guardados, Configuración, Ayuda (Explorar no se elimina: solo cambia de lugar).
2. **Música** queda para una actualización posterior.
3. La pestaña se llama **Zona**.

## Reglas de contenido (derechos de autor y arte explícito)
- **Originalidad:** para publicar en Zona hay que marcar «Esta obra es mía o tengo permiso para compartirla». La base de datos rechaza la publicación si no se marca (`comfort_original`).
- **Motivo de reporte nuevo:** «Contenido robado / sin permiso» (`copyright`). Ya existía «Contenido sexual» (`nudity`) para arte explícito.
- **Términos:** se agregarán reglas específicas de Zona (solo obras propias o con permiso; prohibido el contenido sexual explícito).
- **Límite honesto:** con el plan gratuito no hay detección automática de plagio ni de imágenes explícitas. La moderación se hace con reportes, y quien administra revisa y elimina desde Supabase (tabla `reports`). Mejora futura posible: ocultar automáticamente una obra al recibir varios reportes.
