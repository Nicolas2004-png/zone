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

## Si cambias los textos legales de la app
Desde la carpeta `zone`: `node web/generar-legal.mjs` y haz commit de los dos HTML generados.

## Pendiente antes de promocionar en serio
- Revisión legal de los textos (hoy son borrador).
