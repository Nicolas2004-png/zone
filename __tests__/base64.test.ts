import { base64ToBytes } from '@/utils/base64';

const toB64 = (s: string) => Buffer.from(s, 'binary').toString('base64');

describe('base64ToBytes', () => {
  test.each(['', 'a', 'ab', 'abc', 'abcd', 'ZONE 2026!'])('texto %j', (text) => {
    expect(Buffer.from(base64ToBytes(toB64(text))).toString('binary')).toBe(text);
  });
  test('bytes binarios (como una foto)', () => {
    const bytes = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) % 256);
    const b64 = Buffer.from(bytes).toString('base64');
    expect(Array.from(base64ToBytes(b64))).toEqual(Array.from(bytes));
  });
  test('ignora saltos de línea y espacios', () => {
    expect(Buffer.from(base64ToBytes('SG9s\nYSBN\ndW5k bw==')).toString()).toBe('Hola Mundo');
  });
});
