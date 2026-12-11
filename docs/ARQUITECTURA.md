# FASE 1 — Arquitectura de ZONE

## 0. Decisión: backend 100 % gratuito con Supabase

Firebase obliga a pasar al plan de pago (Blaze, con tarjeta) para usar
**Storage** (fotos/videos) y **Cloud Functions**. Como ZONE debe costar $0,
usamos **Supabase (plan Free)**, que incluye todo sin tarjeta:

| Necesidad de ZONE | Supabase Free |
|---|---|
| Autenticación (correo, verificación, recuperar contraseña) | Supabase Auth — 50.000 usuarios activos/mes |
| Base de datos | PostgreSQL — 500 MB |
| Fotos, videos, audios | Supabase Storage — 1 GB, máx. 50 MB por archivo |
| Chat en tiempo real, "en línea", "escribiendo..." | Realtime — 200 conexiones simultáneas, 2 M mensajes/mes |
| Lógica segura del servidor (contadores, notificaciones) | Triggers de PostgreSQL + Edge Functions (500.000/mes) |
| Seguridad | Row Level Security (RLS) en cada tabla |

**Limitaciones a tener en cuenta (gratis):**
- El proyecto se **pausa tras 7 días sin uso**; se reactiva con un clic en el panel.
- Videos de máximo **50 MB** (≈ 1 min en buena calidad). Comprimimos en el celular antes de subir.
- 1 GB de archivos y 5 GB de descarga al mes: suficiente para desarrollo y primeros usuarios.

Si ZONE crece, se puede pasar a un plan de pago sin cambiar el código.

## 1. Visión general

```
┌──────────────────────────── APP MÓVIL (Expo) ────────────────────────────┐
│  Pantallas (app/)  ──►  Hooks / Contexto  ──►  Servicios (src/services)  │
│   expo-router            estado + caché          auth, users, posts,     │
│                                                  follows, chat, notif.   │
└──────────────────────────────────┬───────────────────────────────────────┘
                                   │  supabase-js (HTTPS + WebSocket tiempo real)
┌──────────────────────────────────▼───────────────────────────────────────┐
│                         SUPABASE (plan Free)                              │
│  Auth ── correo + contraseña, verificación, recuperación                  │
│  PostgreSQL ── usuarios, posts, comentarios, seguidores, chats...         │
│    ├─ Row Level Security: quién puede leer/escribir cada fila             │
│    └─ Triggers: contadores y notificaciones automáticas (sin trampas)     │
│  Storage ── avatars, posts, chats (buckets con políticas por usuario)     │
│  Realtime ── mensajes, presencia "en línea", "escribiendo..."             │
│  Edge Functions ── eliminar cuenta, enviar push (Expo Push, gratis)       │
└───────────────────────────────────────────────────────────────────────────┘
```

**Regla de oro:** las pantallas nunca hablan directo con Supabase. Siempre pasan
por un *servicio*. Si algo cambia en el backend, solo tocamos un archivo.

## 2. Tecnologías y peso aproximado

| Tecnología | Para qué sirve | Espacio / recursos |
|---|---|---|
| **Node.js LTS** (en tu PC) | Ejecuta las herramientas de Expo | ~100 MB |
| **Git** (en tu PC, opcional) | Descargar el proyecto de GitHub | ~300 MB |
| **Expo Go** (en tu celular) | Probar la app escaneando un QR | ~100 MB |
| **Expo SDK + React Native** | Un solo código para Android e iOS | ~250–400 MB en `node_modules` |
| **TypeScript** | Lenguaje principal, detecta errores antes de ejecutar | incluido |
| **expo-router** | Navegación (pestañas, pilas, modales) | ligero |
| **@supabase/supabase-js** | Conectar con Auth, base de datos, Storage y Realtime | ~1 MB |
| **expo-image-picker / expo-video / expo-image** | Elegir fotos/videos, reproducir, caché de imágenes | ligeros |
| **Supabase en la web** | Panel para crear tablas y ver datos | nada que instalar |

❌ **No usaremos:** Android Studio (~10 GB), Kotlin, Docker, Redux, librerías UI pesadas.
El APK final se compila gratis en la nube con **EAS Build** (plan gratuito de Expo).

> **Sin editor de código:** yo escribo el código y lo subo a GitHub. El SQL
> de la base de datos lo pegas en el editor SQL del panel web de Supabase.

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
│   ├── types/                # Modelos TypeScript (Profile, Post, Message...)
│   ├── lib/supabase.ts       # Cliente de Supabase
│   └── utils/                # Fechas, validaciones, formato de números (12.5K)
├── assets/                   # Logo, iconos, fuentes
├── supabase/
│   ├── migrations/           # SQL: tablas, índices, triggers, RLS (por etapas)
│   ├── storage.sql           # Buckets y políticas de archivos
│   └── functions/            # Edge Functions (TypeScript)
└── docs/                     # Esta documentación
```

## 4. Identidad visual (tokens de diseño)

| Token | Valor |
|---|---|
| Fondo | `#000000` |
| Superficie (tarjetas, burbujas recibidas) | `#0E1410` / `#17211B` (negro con un toque verde) |
| Texto principal | `#FFFFFF` |
| Texto secundario | `#A9B2AC` |
| Bordes finos | `rgba(255,255,255,0.22)`, 1 px |
| **Acento** | `#39FF88` (verde eléctrico): botón principal, selección, me gusta, en línea |
| Títulos | Syne Bold / ExtraBold |
| Texto | Inter (pesos 500–700, más legible sobre negro) |
| Destructivo | rojo `#FF453A` (solo eliminar / bloquear) |

Logotipo: **Z** grande en verde eléctrico + **Z O N E** espaciado en blanco debajo. Botones en forma de píldora.

## 5. Seguridad (resumen)

- Supabase Auth con verificación de correo obligatoria.
- **RLS activado en todas las tablas**: nadie lee ni modifica lo que no le corresponde.
- Datos privados (correo, fecha de nacimiento) en tabla aparte solo visible para el dueño.
- Contadores (seguidores, likes, comentarios) los actualizan **triggers** en el servidor; la app no puede tocarlos.
- Chats: solo los participantes leen/escriben; bloqueados no pueden enviar mensajes.
- Storage organizado por `uid`, con validación de tipo y tamaño.
- Cuentas privadas: posts visibles solo para seguidores aceptados.
- La clave `anon` va en la app (es pública por diseño); la clave `service_role` **nunca** sale del servidor.

## 6. Copias de seguridad (gratis)

El plan Free no incluye backups automáticos descargables, así que:
- Todo el esquema vive en `supabase/migrations/` (en GitHub): la estructura se puede recrear siempre.
- Exportación manual de datos desde el panel (CSV) o con un script `pg_dump` que prepararemos en la Fase 12.
