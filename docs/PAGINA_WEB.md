# Página web de instalación (Netlify, gratis)

La web está en la carpeta `web/` (HTML + CSS, sin instalar nada).

## Publicarla en Netlify (una sola vez)
1. Entra a https://app.netlify.com y crea cuenta con **GitHub** (plan gratis).
2. **Add new site → Import an existing project → GitHub** y elige `Nicolas2004-png/zone`.
3. Deja el comando de build **vacío** y el directorio de publicación en **`web`** (ya lo indica `netlify.toml`).
4. **Deploy**. En un minuto tendrás una dirección tipo `algo.netlify.app`.
5. En **Site configuration → Change site name** elige un nombre corto (ej. `zone-app` → `zone-app.netlify.app`).

Desde entonces, cada `git push` a `main` actualiza la web sola.

## Cuando compiles una versión nueva del APK (descarga directa)
El botón «Descargar para Android» baja el archivo directo desde **GitHub Releases**.
1. Compila: `npx eas-cli build -p android --profile preview`.
2. Abre el enlace de la compilación en tu PC y descarga el `.apk`. Renómbralo **`zone.apk`**.
3. En https://github.com/Nicolas2004-png/zone/releases → **Draft a new release**.
4. Pon una etiqueta (ej. `v1.0.1`), un título, arrastra `zone.apk` a «Attach binaries» y pulsa **Publish release**.
5. Listo: la web ya entrega esa versión (`releases/latest/download/zone.apk`). No hay que cambiar nada en `web/`.

## Actualizaciones de la app (dos caminos)

### A) Cambios pequeños y medianos: actualización por aire (sin APK nuevo)
Sirve para todo lo que sea código de la app (pantallas, textos, lógica, estilos, correcciones). **No** sirve si agregas un paquete nativo, un permiso nuevo o cambias `app.json` en cosas nativas: eso es el camino B.
1. Yo hago los cambios y los subo a GitHub.
2. Tú, en cmd dentro de `zone`:
   ```
   git pull
   npx eas-cli update --channel preview --platform android --message "Qué cambió"
   ```
3. Las personas que ya tienen la app instalada la reciben solas: al abrir ZONE (o al volver a ella) la descarga y muestra **«Actualización lista · Reiniciar ahora / Más tarde»**.
Cuando pregunte por el entorno (environment), elige **preview**. Importante: lleva siempre `--platform android` (sin eso intenta preparar la web y falla).
Solo llega a quienes tienen la **misma versión de app** (`version` de `app.json`) que la del update.

### B) Cambios grandes: APK nuevo + aviso de versión
La app lee `web/version.json` al abrirse. Si hay una versión más nueva muestra **«Actualizar ahora / Más tarde»** (abre la descarga del APK). Si la versión instalada es menor que `minimum`, es obligatoria.
Orden correcto (ej. 1.3.0):
1. Sube `version` en `app.json` a `1.3.0` y compila el APK.
2. Publica el release en GitHub con `zone.apk` (pasos de arriba).
3. **Solo después**, edita `web/version.json`: `latest` → `1.3.0` y las novedades en `notes` (es / en / pt). Commit y push; Netlify lo publica en un minuto.
4. Si una versión vieja tiene un fallo grave, sube también `minimum` para forzar la actualización.
Si pones `latest` antes de publicar el release, la gente vería el aviso y bajaría la versión anterior.

En desarrollo (Expo Go) ningún aviso se muestra.

## Si cambias los textos legales de la app
Desde la carpeta `zone`: `node web/generar-legal.mjs` y haz commit de los dos HTML generados.

## Pendiente antes de promocionar en serio
- Revisión legal de los textos (hoy son borrador).
