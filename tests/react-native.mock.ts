// Versión mínima de react-native para las pruebas (solo lo que usa la lógica probada).
type Style = Record<string, unknown> | false | null | undefined | Style[];
function flatten(style: Style): Record<string, unknown> {
  if (!style) return {};
  if (Array.isArray(style)) return style.reduce<Record<string, unknown>>((acc, s) => ({ ...acc, ...flatten(s) }), {});
  return style as Record<string, unknown>;
}
export const StyleSheet = { flatten };
