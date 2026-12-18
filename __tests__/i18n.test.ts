import { getLanguage, setLanguage, tr } from '@/i18n';
import * as account from '@/i18n/dict/account';
import * as chat from '@/i18n/dict/chat';
import * as common from '@/i18n/dict/common';
import * as comfort from '@/i18n/dict/comfort';
import * as legal from '@/i18n/dict/legal';
import { PRIVACY, TERMS } from '@/legal/content';
import * as main from '@/i18n/dict/main';
import * as settings from '@/i18n/dict/settings';

const dicts = { account, chat, comfort, common, legal, main, settings };
const placeholders = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(',');

describe('tr', () => {
  afterEach(() => setLanguage('es'));
  test('español devuelve el mismo texto', () => expect(tr('Seguir')).toBe('Seguir'));
  test('inglés y portugués', () => {
    setLanguage('en');
    expect(getLanguage()).toBe('en');
    expect(tr('Seguir')).toBe('Follow');
    setLanguage('pt');
    expect(tr('Seguir')).toBe('Seguir');
    expect(tr('Guardar')).toBe('Salvar');
  });
  test('variables', () => {
    setLanguage('en');
    expect(tr('Hace {n} h', { n: 3 })).toBe('3 h ago');
    expect(tr('{n} miembros', { n: 12 })).toBe('12 members');
  });
  test('si falta la traducción se ve el español (no se rompe)', () => {
    setLanguage('en');
    expect(tr('Texto que no existe en el diccionario')).toBe('Texto que no existe en el diccionario');
    expect(tr('Sin traducir {x}', { x: 1 })).toBe('Sin traducir 1');
  });
});

describe.each(Object.entries(dicts))('diccionario %s', (_name, d) => {
  test('inglés y portugués tienen exactamente las mismas claves', () => {
    expect(Object.keys(d.pt).sort()).toEqual(Object.keys(d.en).sort());
  });
  test('ninguna traducción está vacía', () => {
    for (const lang of [d.en, d.pt]) for (const [k, v] of Object.entries(lang)) expect([k, v.trim().length > 0]).toEqual([k, true]);
  });
  test('las variables {x} se conservan en cada traducción', () => {
    for (const lang of [d.en, d.pt]) for (const [k, v] of Object.entries(lang)) expect([k, placeholders(v)]).toEqual([k, placeholders(k)]);
  });
});

test('los textos legales están traducidos al inglés y portugués', () => {
  for (const sec of [...TERMS, ...PRIVACY]) {
    for (const key of [sec.title, sec.body]) {
      expect([key, legal.en[key] !== undefined]).toEqual([key, true]);
      expect([key, legal.pt[key] !== undefined]).toEqual([key, true]);
    }
  }
});
