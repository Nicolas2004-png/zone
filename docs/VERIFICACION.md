# Verificación de cuentas (Z azul)

## Cómo funciona
1. La persona abre **Configuración → Verificación**, elige a qué se dedica, pone 1 a 5 enlaces oficiales (https://…) y cuenta su motivo.
2. La solicitud queda **pendiente**. Solo se puede tener una pendiente. Si la rechazan, puede volver a pedir tras **30 días**.
3. **Tú** decides desde Supabase. Ninguna cuenta de la app puede aprobarse ni llamar a la función de revisión (la migración 013 y su prueba lo comprueban).
4. Al resolver, la persona recibe una notificación y, si se aprueba, aparece la **Z azul** junto a su nombre.

## Ver las solicitudes pendientes
Supabase → SQL Editor:
```sql
select r.id, p.username, r.category, r.links, r.reason, r.created_at
from public.verification_requests r
join public.profiles p on p.id = r.user_id
where r.status = 'pending'
order by r.created_at;
```

## Cómo revisar (criterios sugeridos)
- Abre los enlaces: ¿la cuenta enlazada es de la misma persona (mismo nombre, fotos, usuario)?
- Busca que la otra cuenta **enlace de vuelta** a su perfil de ZONE o lo mencione. Es la mejor prueba de que es su dueño.
- Desconfía de cuentas nuevas, sin publicaciones o con enlaces a perfiles sin seguidores.
- Una persona famosa suplantada es el riesgo principal: ante la duda, rechaza.

## Aprobar o rechazar
```sql
-- Aprobar (reemplaza el id por el de la solicitud)
select public.review_verification('ID-DE-LA-SOLICITUD', true);

-- Rechazar con un motivo corto que verá la persona
select public.review_verification('ID-DE-LA-SOLICITUD', false, 'No pudimos confirmar tu identidad con los enlaces enviados.');
```

## Quitar la verificación (por ejemplo, si cambió de identidad o hubo un engaño)
```sql
update public.profiles set is_verified = false where username = 'nombre_de_usuario';
```

## Límites honestos
- Es una revisión **manual y por enlaces**; no hay verificación automática de identidad ni de documentos (no se guardan documentos a propósito).
- Una persona verificada podría cambiar su nombre o usuario después. Revisa de vez en cuando las cuentas verificadas.
- Si algún día hay muchas solicitudes, se puede hacer un panel de administración. Hoy, con pocas, el SQL Editor basta.
