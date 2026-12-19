// Valida a dónde lleva un aviso push. Solo se aceptan rutas internas conocidas:
// un aviso nunca puede mandar a la app a una pantalla arbitraria.
const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';
const ALLOWED = [
  new RegExp(`^/chat/${UUID}$`),
  new RegExp(`^/post/${UUID}$`),
  /^\/user\/[a-z0-9._]{3,30}$/,
  /^\/settings\/verification$/,
  /^\/notifications$/,
];

export function safePushUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return ALLOWED.some((re) => re.test(value)) ? value : null;
}
