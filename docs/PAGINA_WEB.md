# Página web de instalación (Netlify, gratis)

La web está en la carpeta `web/` (HTML + CSS, sin instalar nada).

## Publicarla en Netlify (una sola vez)
1. Entra a https://app.netlify.com y crea cuenta con **GitHub** (plan gratis).
2. **Add new site → Import an existing project → GitHub** y elige `Nicolas2004-png/zone`.
3. Deja el comando de build **vacío** y el directorio de publicación en **`web`** (ya lo indica `netlify.toml`).
4. **Deploy**. En un minuto tendrás una dirección tipo `algo.netlify.app`.
5. En **Site configuration → Change site name** elige un nombre corto (ej. `zone-app` → `zone-app.netlify.app`).

Desde entonces, cada `git push` a `main` actualiza la web sola.

## Cuando compiles una versión nueva del APK
1. Copia el enlace que muestra `npx eas-cli build`.
2. Pégalo en `web/config.js` (`apkUrl`), haz commit y push.

## Si cambias los textos legales de la app
Desde la carpeta `zone`: `node web/generar-legal.mjs` y haz commit de los dos HTML generados.

## Pendiente antes de promocionar en serio
- Revisión legal de los textos (hoy son borrador).
- Enlace de descarga directo al `.apk` (el actual abre la página de la compilación en Expo).
