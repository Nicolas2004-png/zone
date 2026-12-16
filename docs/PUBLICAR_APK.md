# Publicar ZONE como APK (gratis, sin Google Play)

Un **APK** es el instalador de Android. Se genera en la nube de Expo (EAS, plan gratuito: hasta 15 compilaciones Android al mes) y se comparte por enlace. Cada persona lo descarga e instala; Android pedirá permitir "instalar apps de origen desconocido".

## Antes de empezar
- `npm test` → todo en verde, y `npx tsc --noEmit` sin errores.
- Migraciones 001 a 011 ejecutadas y `012_auditoria_seguridad.sql` → `AUDITORIA OK`.
- SMTP de Gmail configurado en Supabase (ver `SUPABASE_CONFIGURACION.md`). Gmail permite unos 500 correos al día.
- Versiones de paquetes alineadas: `npx expo install --check` (responder `n` si pregunta y mandar la lista; o `y` para corregir).

## 1. Cuenta de Expo (gratis)
1. Crea una cuenta en https://expo.dev/signup
2. En cmd, dentro de la carpeta `zone`:
```
npx eas-cli login
npx eas-cli init
```
`init` crea el proyecto en Expo y añade su identificador a `app.json`. Hay que subir ese cambio a GitHub.

## 2. Variables del proyecto (sin guardarlas en GitHub)
El archivo `.env` no se sube a la compilación. Hay que dar a EAS la URL y la llave **publishable** (nunca la secret):
```
npx eas-cli env:create
```
Te hará preguntas. Crea dos variables, para el entorno **preview**, con visibilidad **plaintext**:
- `EXPO_PUBLIC_SUPABASE_URL` = `https://TU-PROYECTO.supabase.co`
- `EXPO_PUBLIC_SUPABASE_KEY` = tu llave `sb_publishable_…`

## 3. Compilar
```
npx eas-cli build -p android --profile preview
```
Tarda de 10 a 30 minutos (cola gratuita). Al terminar da un enlace para **descargar el .apk** y un código QR.

## 4. Compartir e instalar
1. Manda el enlace de descarga a tus probadores (WhatsApp, etc.).
2. En el teléfono: abrir el enlace → descargar → permitir "instalar apps desconocidas" para ese navegador → instalar.
3. Al abrir ZONE, crear cuenta con el código del correo.

## Actualizar la app
Sube el cambio a GitHub, aumenta `version` en `app.json` si quieres, y repite el paso 3. Cada persona debe instalar el APK nuevo.

## Más adelante
- **Avisos con la app cerrada (push):** requieren Firebase (gratis) y `expo-notifications`. Se hace en una fase aparte.
- **Google Play:** cuenta de pago única de 25 USD. Para cuentas personales nuevas, Google exige una prueba cerrada con 12 probadores durante 14 días antes de publicar.
