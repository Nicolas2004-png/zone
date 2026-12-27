jest.mock('expo-sqlite/localStorage/install', () => ({}), { virtual: true });

jest.mock('react-native', () => ({ Appearance: { getColorScheme: () => 'dark' } }), { virtual: true });
import { resolveScheme } from '../src/theme/themeMode';
import { isPaletteKey, lightAccent, mixWithBlack, PALETTES, paletteColors, withAlpha } from '../src/theme/palettes';

describe('paletas', () => {
  it('todas las claves son válidas y los acentos son hex', () => {
    for (const p of PALETTES) {
      expect(isPaletteKey(p.key)).toBe(true);
      expect(p.accent).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    expect(isPaletteKey('rojo')).toBe(false);
    expect(isPaletteKey(undefined)).toBe(false);
  });
  it('mezcla con negro y transparencia', () => {
    expect(mixWithBlack('#FFFFFF', 0.5)).toBe('#808080');
    expect(mixWithBlack('#39FF88', 0)).toBe('#000000');
    expect(withAlpha('#FF6B9D', 0.14)).toBe('rgba(255,107,157,0.14)');
  });
  it('cada paleta da superficies oscuras y su acento', () => {
    for (const p of PALETTES) {
      const c = paletteColors(p.key);
      expect(c.accent).toBe(p.accent);
      expect(c.buttonPrimary).toBe(p.accent);
      expect(c.surface).toMatch(/^#[0-3][0-9a-f][0-3][0-9a-f][0-3][0-9a-f]$/);
    }
  });
  it('modo claro: acentos oscurecidos y superficies claras', () => {
    for (const p of PALETTES) {
      const c = paletteColors(p.key, 'light');
      expect(c.accent).toBe(lightAccent(p.key));
      expect(c.surface).toMatch(/^#[c-f][0-9a-f][c-f][0-9a-f][c-f][0-9a-f]$/);
    }
    expect(lightAccent('white')).toBe('#111111');
  });
  it('resuelve el modo automático según el teléfono', () => {
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', null)).toBe('dark');
  });
});
