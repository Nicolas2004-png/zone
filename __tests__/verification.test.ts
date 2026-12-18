import { MAX_LINKS, VERIFICATION_CATEGORIES, cleanRequest, isValidLink } from '@/constants/verification';

describe('verificación', () => {
  test('las categorías coinciden con la base de datos (migración 013)', () => {
    expect(VERIFICATION_CATEGORIES.map((c) => c.value).sort()).toEqual(['actor', 'artist', 'athlete', 'creator', 'journalist', 'other']);
  });

  test('enlaces: solo https con dominio y sin espacios', () => {
    expect(isValidLink('https://instagram.com/yo')).toBe(true);
    expect(isValidLink('  https://tiktok.com/@yo  ')).toBe(true);
    expect(isValidLink('http://instagram.com/yo')).toBe(false);
    expect(isValidLink('instagram.com/yo')).toBe(false);
    expect(isValidLink('https://sin dominio')).toBe(false);
    expect(isValidLink('https://localhost')).toBe(false);
    expect(isValidLink('https://a.com/' + 'x'.repeat(300))).toBe(false);
  });

  test('cleanRequest limpia repetidos y vacíos', () => {
    const r = cleanRequest([' https://a.com/yo ', 'https://a.com/yo', ''], 'Soy creador de contenido');
    expect(r).toEqual({ links: ['https://a.com/yo'], ok: true });
  });

  test('cleanRequest rechaza sin enlaces, motivo corto o demasiados enlaces', () => {
    expect(cleanRequest([''], 'Soy creador de contenido').ok).toBe(false);
    expect(cleanRequest(['https://a.com/yo'], 'corto').ok).toBe(false);
    const many = Array.from({ length: MAX_LINKS + 1 }, (_, i) => `https://a.com/${i}`);
    expect(cleanRequest(many, 'Soy creador de contenido').ok).toBe(false);
    expect(cleanRequest(['https://a.com/yo', 'malo'], 'Soy creador de contenido').ok).toBe(false);
  });
});
