import { COMFORT_CATEGORIES, canShareInZone, comfortInfo } from '@/constants/comfort';
import { en, pt } from '@/i18n/dict/comfort';
import { setLanguage, tr } from '@/i18n';

describe('Zona de confort', () => {
  afterEach(() => setLanguage('es'));

  test('las categorías coinciden con la base de datos (migración 012)', () => {
    expect(COMFORT_CATEGORIES.map((c) => c.value).sort()).toEqual(
      ['crafts', 'drawing', 'ideas', 'other', 'photography', 'writing'],
    );
  });

  test('comfortInfo', () => {
    expect(comfortInfo('drawing')?.label).toBe('Dibujo y pintura');
    expect(comfortInfo(null)).toBeUndefined();
    expect(comfortInfo(undefined)).toBeUndefined();
  });

  test('no se puede compartir sin categoría o sin declarar originalidad', () => {
    expect(canShareInZone(undefined, true, true)).toBe(false);
    expect(canShareInZone('writing', false, false)).toBe(false);
  });

  test('dibujo, fotografía y manualidades exigen foto o video', () => {
    for (const c of ['drawing', 'photography', 'crafts'] as const) {
      expect(canShareInZone(c, true, false)).toBe(false);
      expect(canShareInZone(c, true, true)).toBe(true);
    }
  });

  test('escritura, ideas y otro aceptan solo texto', () => {
    for (const c of ['writing', 'ideas', 'other'] as const) expect(canShareInZone(c, true, false)).toBe(true);
  });

  test('todas las categorías y textos están traducidos', () => {
    for (const c of COMFORT_CATEGORIES) {
      const known = (k: string) => en[k] !== undefined || ['Fotografía', 'Otro'].includes(k);
      expect([c.label, known(c.label)]).toEqual([c.label, true]);
    }
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort());
    setLanguage('en');
    expect(tr('Zona de confort')).toBe('Comfort zone');
    expect(tr('Fotografía')).toBe('Photography');
  });
});
