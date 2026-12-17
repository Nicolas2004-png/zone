# Zona de confort — diseño (borrador para aprobar)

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
1. **Pestaña "Zona"** en la barra inferior (queda: Inicio · Explorar · Crear · Zona · Mensajes · Perfil).
2. Arriba, chips de categorías para filtrar ("Todo", "Dibujo", "Música"...).
3. Lista de publicaciones de esa categoría, de lo más reciente a lo más nuevo, respetando privacidad (públicas, o de seguidores si los sigues).
4. En **Crear**: un interruptor "Compartir también en Zona de confort" que, al activarlo, pide elegir la categoría.
5. Las categorías aparecen como etiqueta en la tarjeta de la publicación.

## Cambios técnicos
- **Base de datos (migración 012):** columna `comfort_category` en `posts` (valores permitidos con `check`), índice por categoría y fecha. Se actualizan las funciones que crean y listan publicaciones. Sin dato falso: todo lo existente queda como "sin categoría".
- **App:** nueva pantalla `app/(tabs)/comfort.tsx`, selector de categoría en `create.tsx`, etiqueta en `PostCard`, textos en el sistema de idiomas (español/inglés), pruebas.
- **Seguridad:** la categoría pasa por las mismas reglas (RLS) que la publicación; la validación de valores se hace en la base de datos, no solo en la app.

## Fases
- Z.1 Base de datos + pruebas SQL
- Z.2 Selector en Crear + etiqueta en tarjetas
- Z.3 Pestaña Zona con filtros
- Z.4 Idiomas y pruebas automáticas
- Z.5 (opcional) Publicaciones de audio para la categoría Música
- Z.6 Aviso de versión nueva dentro de la app
- Luego: compilar APK nuevo, subir release, promoción.

## Decisiones pendientes
1. ¿Seis pestañas en la barra o reemplazar/mover alguna?
2. ¿Música en esta actualización (Z.5) o después?
3. Nombre de la pestaña (propuesta: "Zona").
