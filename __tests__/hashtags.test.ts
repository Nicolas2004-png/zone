import { cleanTag, splitHashtags } from '../src/utils/hashtags';

describe('hashtags', () => {
  it('detecta etiquetas y conserva el resto del texto', () => {
    expect(splitHashtags('Hola #Dibujo y #arte_2026!')).toEqual([
      { text: 'Hola ' },
      { text: '#Dibujo', tag: 'dibujo' },
      { text: ' y ' },
      { text: '#arte_2026', tag: 'arte_2026' },
      { text: '!' },
    ]);
  });
  it('ignora lo que no es una etiqueta', () => {
    expect(splitHashtags('a#b #x &#hola #')).toEqual([{ text: 'a#b #x &#hola #' }]);
  });
  it('acepta tildes y empieza por la etiqueta', () => {
    expect(splitHashtags('#Año nuevo')).toEqual([{ text: '#Año', tag: 'año' }, { text: ' nuevo' }]);
  });
  it('limpia lo que se escribe al buscar', () => {
    expect(cleanTag('#Música!!')).toBe('música');
  });
});
