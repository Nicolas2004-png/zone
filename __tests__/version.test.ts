import { compareVersions, evaluateUpdate, parseUpdateInfo } from '@/utils/version';

const ALLOWED = ['https://github.com/Nicolas2004-png/zone/', 'https://zone-social.netlify.app/', 'https://nicolas2004-png.github.io/zone/'];
const good = {
  latest: '1.2.0',
  minimum: '1.0.0',
  apkUrl: 'https://github.com/Nicolas2004-png/zone/releases/latest/download/zone.apk',
  notes: { es: ['Novedad'], en: ['News'] },
};

describe('compareVersions', () => {
  test('orden numérico, no de texto', () => {
    expect(compareVersions('1.10.0', '1.9.2')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
    expect(compareVersions('1.0', '1.0.0')).toBe(0);
    expect(compareVersions('0.9.9', '1.0.0')).toBeLessThan(0);
  });
});

describe('parseUpdateInfo', () => {
  test('lee el idioma pedido y cae al español', () => {
    expect(parseUpdateInfo(good, 'en', ALLOWED)?.notes).toEqual(['News']);
    expect(parseUpdateInfo(good, 'pt', ALLOWED)?.notes).toEqual(['Novedad']);
  });
  test('rechaza datos dañados', () => {
    expect(parseUpdateInfo(null, 'es', ALLOWED)).toBeNull();
    expect(parseUpdateInfo({ ...good, latest: 'abc' }, 'es', ALLOWED)).toBeNull();
    expect(parseUpdateInfo({}, 'es', ALLOWED)).toBeNull();
  });
  test('rechaza enlaces de descarga que no sean de ZONE', () => {
    expect(parseUpdateInfo({ ...good, apkUrl: 'https://malo.example/zone.apk' }, 'es', ALLOWED)).toBeNull();
    expect(parseUpdateInfo({ ...good, apkUrl: 'http://github.com/Nicolas2004-png/zone/x.apk' }, 'es', ALLOWED)).toBeNull();
    expect(parseUpdateInfo({ ...good, apkUrl: 'https://github.com/otro/zone/x.apk' }, 'es', ALLOWED)).toBeNull();
  });
  test('sin notas no falla', () => {
    expect(parseUpdateInfo({ ...good, notes: undefined }, 'es', ALLOWED)?.notes).toEqual([]);
  });
});

describe('evaluateUpdate', () => {
  const info = parseUpdateInfo(good, 'es', ALLOWED)!;
  test('al día', () => expect(evaluateUpdate('1.2.0', info)).toEqual({ available: false, mandatory: false }));
  test('hay versión nueva, opcional', () => expect(evaluateUpdate('1.1.0', info)).toEqual({ available: true, mandatory: false }));
  test('versión demasiado vieja: obligatoria', () => {
    const strict = { ...info, minimum: '1.1.0' };
    expect(evaluateUpdate('1.0.0', strict)).toEqual({ available: true, mandatory: true });
  });
  test('una versión más nueva que la publicada no pide nada', () => {
    expect(evaluateUpdate('2.0.0', info).available).toBe(false);
  });
});
