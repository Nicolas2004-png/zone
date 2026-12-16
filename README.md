# ZONE

Red social móvil, elegante y minimalista (negro y blanco).
Construida con **React Native + Expo + TypeScript** y **Supabase** (plan gratuito).

## Estado

| Fase | Descripción | Estado |
|---|---|---|
| 1 | Planificación y arquitectura | ✅ |
| 2 | Configuración del entorno | ✅ |
| 3 | Estructura del proyecto | ✅ |
| 4 | Diseño de pantallas | ✅ |
| 5 | Registro e inicio de sesión | ✅ |
| 6 | Base de datos y backend | ✅ |
| 7 | Publicaciones y feed | ✅ |
| 8 | Perfiles y seguidores | ✅ |
| 9 | Mensajería | ✅ |
| 10 | Notificaciones | ✅ (avisos con la app cerrada: Fase 13) |
| 11 | Seguridad y privacidad | ✅ |
| 12 | Pruebas y corrección de errores | 🟡 12.1 pruebas automáticas (npm test) listas · 12.2 pruebas manuales en curso |
| 13 | Preparar publicación | 🟡 13.1 textos legales y guía de APK listos |

## Documentación

- [Arquitectura (Fase 1)](docs/ARQUITECTURA.md)
- [Modelo de datos](docs/MODELO_DE_DATOS.md)
- [Configuración de Supabase](docs/SUPABASE_CONFIGURACION.md)

## Cómo ejecutar ZONE en tu celular

1. Instala **Expo Go** desde Play Store.
2. En tu PC (terminal / símbolo del sistema):
   ```bash
   git clone https://github.com/Nicolas2004-png/zone.git
   cd zone
   npm install
   npx expo start
   ```
3. Escanea el código QR con Expo Go (PC y celular en la misma red Wi-Fi).

Para traer los cambios nuevos más adelante: `git pull` y luego `npm install`.
