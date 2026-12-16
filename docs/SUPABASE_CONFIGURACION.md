# Configuración de Supabase para ZONE

## 1. Crear el proyecto (gratis)

1. Entra a https://supabase.com/dashboard → **New project**.
2. Organización: la tuya (plan **Free**).
3. **Project name:** `zone`
4. **Database password:** pulsa *Generate a password* y guárdala en un lugar seguro.
   ⚠️ No la compartas con nadie (tampoco conmigo). La app no la necesita.
5. **Region:** `South America (São Paulo)` (la más cercana a Colombia).
6. **Create new project** y espera 1–2 minutos.

## 2. Obtener la URL y la clave pública

En el panel del proyecto pulsa **Connect** (arriba) → pestaña **Mobile Frameworks** → **Expo React Native**,
o ve a **Project Settings → API Keys**.

Copia:
- **Project URL:** `https://xxxxxxxx.supabase.co`
- **Publishable key:** empieza por `sb_publishable_...` (si solo ves *anon key*, sirve igual).

Estas dos son públicas por diseño y van dentro de la app.
❌ **Nunca** compartas la *secret key* / *service_role key*.

## 3. Correos con código de 6 dígitos

ZONE verifica el correo y recupera contraseñas con un **código**, no con un enlace
(así funciona dentro de Expo Go y en la app final).

Ve a **Authentication → Emails → Templates**.

### Confirm sign up

**Subject:** `Tu código de verificación de ZONE`

**Body (pegar todo):**

```html
<div style="background:#000;padding:40px 24px;font-family:Arial,Helvetica,sans-serif;text-align:center">
  <div style="font-family:Arial,Helvetica,sans-serif;color:#39FF88;font-size:64px;font-weight:800;line-height:1">Z</div>
  <div style="font-family:Arial,Helvetica,sans-serif;color:#fff;font-size:12px;font-weight:bold;letter-spacing:8px;margin-top:4px">ZONE</div>
  <p style="color:#fff;font-size:16px;margin-top:32px">Tu código de verificación es:</p>
  <p style="color:#39FF88;font-size:36px;letter-spacing:10px;font-weight:bold;margin:16px 0">{{ .Token }}</p>
  <p style="color:#8E8E93;font-size:13px">Escríbelo en la app para activar tu cuenta.<br>Si no creaste una cuenta en ZONE, ignora este correo.</p>
</div>
```

### Reset password

**Subject:** `Restablece tu contraseña de ZONE`

**Body (pegar todo):**

```html
<div style="background:#000;padding:40px 24px;font-family:Arial,Helvetica,sans-serif;text-align:center">
  <div style="font-family:Arial,Helvetica,sans-serif;color:#39FF88;font-size:64px;font-weight:800;line-height:1">Z</div>
  <div style="font-family:Arial,Helvetica,sans-serif;color:#fff;font-size:12px;font-weight:bold;letter-spacing:8px;margin-top:4px">ZONE</div>
  <p style="color:#fff;font-size:16px;margin-top:32px">Tu código para crear una contraseña nueva es:</p>
  <p style="color:#39FF88;font-size:36px;letter-spacing:10px;font-weight:bold;margin:16px 0">{{ .Token }}</p>
  <p style="color:#8E8E93;font-size:13px">Si no lo pediste, ignora este correo: tu contraseña no cambiará.</p>
</div>
```

Pulsa **Save** en cada plantilla.

> Si al crear un proyecto nuevo (o si lo restauras) los correos llegan con el remitente
> **"Supabase Auth"** y el diseño básico, es porque estas plantillas y el SMTP no se copian
> entre proyectos: hay que volver a pegarlas y a configurar el SMTP (secciones 3 y 5).

## 4. Límite de correos del plan gratuito

El servicio de correo incluido en Supabase:
- Solo envía a correos de los **miembros del equipo** del proyecto (tu propio correo sí funciona).
- Máximo **2 correos por hora**.

Es suficiente para probar ZONE tú mismo. Antes de abrir ZONE a otras personas (Fase 13)
conectaremos un servicio SMTP gratuito (por ejemplo Brevo, 300 correos/día gratis)
en **Authentication → Emails → SMTP Settings**.

Para invitar a alguien a probar mientras tanto: **Organization → Team → Invite** con su correo.

## 5. Remitente "ZONE" con Gmail (SMTP propio)

El nombre del remitente solo se puede cambiar con SMTP propio. En **Authentication → Emails → SMTP Settings**:

| Campo | Valor |
|---|---|
| Enable custom SMTP | Activado |
| Sender email | tu Gmail (el mismo del usuario SMTP) |
| Sender name | `ZONE` |
| Host | `smtp.gmail.com` |
| Port number | `465` |
| Username | tu Gmail completo |
| Password | la **contraseña de aplicación** de Google (16 letras, sin espacios) |

La contraseña de aplicación se crea en tu cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones.
**Nunca la compartas con nadie ni la guardes en GitHub.**
