import { setLanguage } from '@/i18n';
import {
  normalizeUsername, USERNAME_REGEX, validateDisplayName, validateEmail, validateLoginPassword,
  validatePassword, validatePasswordMatch, validateUsername,
} from '@/utils/validation';

beforeEach(() => setLanguage('es'));

describe('correo', () => {
  test('vacío', () => expect(validateEmail('  ')).toBe('Escribe tu correo electrónico'));
  test('inválidos', () => {
    for (const e of ['a', 'a@b', 'a@b.c', '@b.com', 'a b@c.com']) expect(validateEmail(e)).toBe('El correo no es válido');
  });
  test('válidos', () => {
    for (const e of ['a@b.co', ' nico@gmail.com ', 'x.y+z@dominio.org']) expect(validateEmail(e)).toBeUndefined();
  });
});

describe('contraseña', () => {
  test('vacía', () => expect(validatePassword('')).toBe('Escribe una contraseña'));
  test('muy corta', () => expect(validatePassword('abc123')).toBe('Mínimo 8 caracteres'));
  test('sin números o sin letras', () => {
    expect(validatePassword('abcdefgh')).toBe('Debe tener letras y números');
    expect(validatePassword('12345678')).toBe('Debe tener letras y números');
  });
  test('válida', () => expect(validatePassword('abcdefg1')).toBeUndefined());
  test('login solo exige que no esté vacía', () => {
    expect(validateLoginPassword('')).toBe('Escribe tu contraseña');
    expect(validateLoginPassword('x')).toBeUndefined();
  });
  test('confirmación', () => {
    expect(validatePasswordMatch('abc12345', '')).toBe('Repite la contraseña');
    expect(validatePasswordMatch('abc12345', 'abc12346')).toBe('Las contraseñas no coinciden');
    expect(validatePasswordMatch('abc12345', 'abc12345')).toBeUndefined();
  });
});

describe('usuario y nombre', () => {
  test('reglas del usuario', () => {
    expect(validateUsername('')).toBe('Elige un nombre de usuario');
    expect(validateUsername('ab')).toBe('Mínimo 3 caracteres');
    expect(validateUsername('a'.repeat(31))).toBe('Máximo 30 caracteres');
    expect(validateUsername('Nico')).toBe('Solo minúsculas, números, punto y guion bajo');
    expect(validateUsername('nico-2004')).toBe('Solo minúsculas, números, punto y guion bajo');
    expect(validateUsername('nico_2004.x')).toBeUndefined();
  });
  test('regex coincide con la base de datos (3 a 30, a-z 0-9 . _)', () => {
    expect(USERNAME_REGEX.test('abc')).toBe(true);
    expect(USERNAME_REGEX.test('a'.repeat(30))).toBe(true);
    expect(USERNAME_REGEX.test('a'.repeat(31))).toBe(false);
    expect(USERNAME_REGEX.test('ab')).toBe(false);
  });
  test('normalizar mientras teclea', () => {
    expect(normalizeUsername('Nico Perez-99!')).toBe('nicoperez99');
    expect(normalizeUsername('A.B_c')).toBe('a.b_c');
  });
  test('nombre', () => {
    expect(validateDisplayName(' ')).toBe('Escribe tu nombre');
    expect(validateDisplayName('x'.repeat(51))).toBe('Máximo 50 caracteres');
    expect(validateDisplayName('Nicolás')).toBeUndefined();
  });
});

describe('mensajes traducidos', () => {
  test('inglés y portugués', () => {
    setLanguage('en');
    expect(validateEmail('')).toBe('Enter your email');
    setLanguage('pt');
    expect(validateEmail('')).toBe('Digite seu e-mail');
  });
});
