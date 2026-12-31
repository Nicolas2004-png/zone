import { parseRecent, pushRecent } from '@/utils/recentSearches';

describe('búsquedas recientes', () => {
  it('añade al principio sin repetir', () => {
    expect(pushRecent(['ana', 'luis'], 'Luis')).toEqual(['Luis', 'ana']);
  });
  it('ignora textos muy cortos y limita a 8', () => {
    expect(pushRecent(['a'], ' b ')).toEqual(['a']);
    const many = Array.from({ length: 8 }, (_, i) => `x${i}`);
    expect(pushRecent(many, 'nuevo')).toHaveLength(8);
  });
  it('lee JSON dañado como lista vacía', () => {
    expect(parseRecent('{no')).toEqual([]);
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent('["a",3]')).toEqual(['a']);
  });
});
