# FASE 1 — Arquitectura de ZONE

## 1. Visión general

```
┌──────────────────────────── APP MÓVIL (Expo) ────────────────────────────┐
│                                                                          │
│  Pantallas (app/)  ──►  Hooks / Estado  ──►  Servicios (src/services)    │
│   expo-router            React Context         auth, users, posts,       │
│                          + caché local         follows, chat, notif.     │
│                                                                          │
└──────────────────────────────────┬───────────────────────────────────────┘
                                   │  Firebase JS SDK (HTTPS + tiempo real)
┌──────────────────────────────────▼───────────────────────────────────────┐
│                              FIREBASE                                     │
│  Authentication ── correo + contraseña, verificación, recuperación        │
│  Cloud Firestore ── usuarios, posts, comentarios, seguidores, chats...    │
│  Storage ── fotos de perfil, fotos/videos de posts, archivos de chat      │
│  Cloud Functions ── contadores, notificaciones, borrado de cuenta         │
│  Cloud Messaging (FCM) + Expo Push ── notificaciones push                 │
│  Security Rules ── quién puede leer/escribir cada cosa                    │
└───────────────────────────────────────────────────────────────────────────┘
```

**Regla de oro:** las pantallas nunca hablan directo con Firebase. Siempre pasan
por un *servicio*. Así, si algo cambia en el backend, solo tocamos un archivo.

## 2. Tecnologías y peso aproximado

| Tecnología | Para qué sirve | Espacio / recursos |
|---|---|---|
| **Node.js LTS** (en tu PC) | Ejecuta las herramientas de Expo | ~100 MB |
| **Git** (en tu PC, opcional) | Descargar el proyecto de GitHub | ~300 MB |
| **Expo Go** (en tu celular) | Probar la app escaneando un QR, sin Android Studio | ~100 MB |
| **Expo SDK + React Native** | Framework de la app (Android + iOS con un solo código) | ~250–400 MB en `node_modules` |
| **TypeScript** | Lenguaje principal, detecta errores antes de ejecutar | incluido |
| **expo-router** | Navegación por archivos (pestañas, pilas, modales) | ligero |
| **Firebase JS SDK** | Conectar con Auth, Firestore y Storage | ~5 MB |
| **expo-image-picker / expo-av / expo-image** | Elegir fotos/videos, reproducir video, caché de imágenes | ligeros |
| **Firebase CLI** (Fase 6) | Publicar reglas de seguridad y Cloud Functions | ~150 MB |

❌ **No usaremos:** Android Studio (~10 GB), Kotlin, Redux, librerías UI pesadas.
Para compilar el APK final (Fase 13) usaremos **EAS Build**, que compila en la
nube de Expo: no necesitas instalar nada pesado.

> **Sin editor de código:** yo escribo el código y lo subo a GitHub. Tú solo
> descargas el proyecto, ejecutas 2 comandos y pruebas en tu celular.
> Si algún día quieres editar, puedes usar el editor web de GitHub (tecla `.`).

## 3. Estructura inicial del proyecto

```
zone/
├── app/                      # Pantallas (expo-router: cada archivo = una ruta)
│   ├── _layout.tsx           # Layout raíz: fuentes, tema, sesión
│   ├── index.tsx             # Splash con el logotipo Z / ZONE
│   ├── (auth)/               # Bienvenida, login, registro, recuperar, verificar
│   ├── (tabs)/               # Inicio · Explorar · Crear · Mensajes · Perfil
│   ├── post/[id].tsx         # Detalle de publicación + comentarios
│   ├── user/[username].tsx   # Perfil de otro usuario
│   ├── chat/[id].tsx         # Conversación
│   └── settings/             # 12 pantallas de configuración
├── src/
│   ├── components/           # Botones, inputs, avatar, PostCard, burbujas...
│   ├── theme/                # Colores, tipografías, espaciados (identidad ZONE)
│   ├── services/             # auth, users, posts, follows, chat, notifications, storage
│   ├── hooks/                # useAuth, useFeed, useConversation...
│   ├── context/              # AuthContext, SettingsContext
│   ├── types/                # Modelos TypeScript (User, Post, Message...)
│   ├── config/firebase.ts    # Inicialización de Firebase
│   └── utils/                # Fechas, validaciones, formato de números (12.5K)
├── assets/                   # Logo, iconos, fuentes
├── firebase/
│   ├── firestore.rules       # Reglas de seguridad de la base de datos
│   ├── storage.rules         # Reglas de seguridad de archivos
│   ├── firestore.indexes.json
│   └── functions/            # Cloud Functions (TypeScript)
└── docs/                     # Esta documentación
```

## 4. Identidad visual (tokens de diseño)

| Token | Valor |
|---|---|
| Fondo | `#000000` |
| Superficie (tarjetas, burbujas recibidas) | `#141414` / `#1C1C1E` |
| Texto principal | `#FFFFFF` |
| Texto secundario | `#8E8E93` |
| Bordes finos | `rgba(255,255,255,0.25)`, 1 px |
| Títulos | Serif (Playfair Display / Cormorant) |
| Texto | Sans moderna (Inter) |
| Estado en línea | verde discreto (único color permitido además de B/N) |

Logotipo: **Z** serif grande + **Z O N E** espaciado debajo. Solo blanco y negro.
Navegación inferior: Inicio · Explorar · Crear · Mensajes · Perfil (según tus diseños).

## 5. Seguridad (resumen)

- Firebase Auth con verificación de correo obligatoria para publicar.
- Datos privados (correo, fecha de nacimiento) separados en `users/{uid}/private/`.
- Contadores (seguidores, likes...) solo los modifica Cloud Functions.
- Chats: solo los participantes pueden leer/escribir.
- Storage organizado por `uid`, con validación de tipo y tamaño.
- Cuentas privadas: posts visibles solo para seguidores aceptados.

## 6. Costos de Firebase

Empezamos con el **plan Spark (gratis)**. Cloud Functions y Storage nuevo
requieren el **plan Blaze** (pago por uso, con cuota gratuita amplia; para
pruebas normalmente cuesta $0). Se activa en la Fase 6, con alerta de presupuesto.
