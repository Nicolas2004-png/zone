// Textos legales de ZONE (borrador). Están en español; se traducen con el sistema i18n (src/i18n/dict/legal.ts).
// ⚠️ Antes de abrir ZONE al público conviene que una persona con conocimientos legales los revise.
export type LegalSection = { title: string; body: string };

export const LAST_UPDATE = '30 de diciembre de 2026';

export const TERMS: LegalSection[] = [
  { title: '1. Qué es ZONE', body: 'ZONE es una red social para compartir fotos, videos y textos, seguir a otras personas y escribirles mensajes. Al crear una cuenta aceptas estas condiciones.' },
  { title: '2. Tu cuenta', body: 'Debes tener al menos 13 años (o la edad mínima que exija tu país). Eres responsable de la contraseña de tu cuenta y de lo que ocurra con ella. Da datos verdaderos y no te hagas pasar por otra persona.' },
  { title: '3. Tu contenido', body: 'Lo que publicas es tuyo. Nos das permiso para mostrarlo dentro de ZONE según la privacidad que elijas (público o solo seguidores). Solo publica contenido que tengas derecho a compartir.' },
  { title: '4. Normas de convivencia', body: 'No se permite el acoso, el discurso de odio, la violencia, el contenido sexual explícito, las estafas, el spam ni la suplantación de identidad. No publiques datos privados de otras personas sin su permiso.' },
  { title: '5. Reportes y bloqueos', body: 'Puedes reportar publicaciones, personas y conversaciones, y bloquear a quien te moleste. Podemos retirar contenido o suspender cuentas que incumplan estas normas.' },
  { title: '6. Disponibilidad', body: 'ZONE se ofrece tal cual, sin garantía de funcionar sin interrupciones. Podemos cambiar o dejar de ofrecer funciones. Haz copias de lo que no quieras perder.' },
  { title: '7. Eliminar tu cuenta', body: 'Puedes eliminar tu cuenta en cualquier momento desde Configuración. Se borrarán tu perfil, publicaciones, comentarios, mensajes y archivos.' },
  { title: '8. Cambios y contacto', body: 'Podemos actualizar estas condiciones y te avisaremos dentro de la app. Si tienes dudas, escríbenos al correo de soporte de la pantalla de Ayuda.' },
];

export const PRIVACY: LegalSection[] = [
  { title: '1. Qué datos guardamos', body: 'Tu correo, nombre, nombre de usuario, foto, biografía, las publicaciones, comentarios, mensajes y archivos que subes, a quién sigues y quién te sigue, y tus ajustes de la app.' },
  { title: '2. Para qué los usamos', body: 'Para que ZONE funcione: mostrar tu perfil y tus publicaciones, entregar mensajes, enviarte códigos de verificación y avisos, y mantener la seguridad (reportes, bloqueos y límites contra el abuso).' },
  { title: '3. Quién puede ver qué', body: 'Tu perfil y tus publicaciones públicas las ven las personas con cuenta. Si tu cuenta es privada o una publicación es solo para seguidores, solo la ven quienes te siguen. Tus mensajes solo los ven las personas de la conversación. Los archivos del chat son privados.' },
  { title: '4. Estado en línea y lectura', body: 'Puedes apagar en Privacidad el estado "en línea" y las confirmaciones de lectura. Con ellos apagados, los demás no ven esa información.' },
  { title: '5. Dónde se guardan', body: 'Tus datos se guardan en Supabase, un servicio de bases de datos en la nube. Las comunicaciones van cifradas y el acceso está protegido con reglas de seguridad por usuario. No vendemos tus datos ni mostramos publicidad.' },
  { title: '6. Permisos del teléfono', body: 'ZONE pide acceso a tus fotos y videos para publicar, y al micrófono para grabar notas de voz. Solo se usan cuando tú lo eliges.' },
  { title: '7. Tus derechos', body: 'Puedes ver y editar tus datos en tu perfil, descargar tu información pidiéndola al correo de soporte y eliminar tu cuenta y todos tus datos desde Configuración.' },
  { title: '8. Asistente con inteligencia artificial', body: 'Si usas el asistente de ZONE o la ayuda para escribir, el texto que escribes allí se envía a un proveedor externo de inteligencia artificial (Groq) solo para generar la respuesta. No envíes datos privados. Tu cuenta tiene un límite diario de consultas. Las respuestas pueden contener errores. No enviamos tus mensajes privados ni tus publicaciones a la inteligencia artificial.' },
  { title: '9. Menores y cambios', body: 'ZONE no está dirigida a menores de 13 años. Si cambiamos esta política, te avisaremos en la app. Para cualquier duda, escribe al correo de soporte de la pantalla de Ayuda.' },
];
