import { scaleText, setTextScale } from '@/theme/textScale';

afterEach(() => setTextScale('normal'));

describe('scaleText', () => {
  test('normal no cambia nada', () => {
    expect(scaleText({ fontSize: 15, lineHeight: 21 })).toEqual({ fontSize: 15, lineHeight: 21 });
  });
  test('pequeño y grande escalan fuente e interlineado', () => {
    setTextScale('small');
    expect(scaleText({ fontSize: 20, lineHeight: 25 })).toEqual({ fontSize: 17.6, lineHeight: 22 });
    setTextScale('large');
    expect(scaleText({ fontSize: 20, lineHeight: 25 })).toEqual({ fontSize: 23.6, lineHeight: 29.5 });
  });
  test('combina estilos y respeta los que no son de tamaño', () => {
    setTextScale('large');
    const out = scaleText([{ fontSize: 10, color: 'red' }, false, { fontSize: 20 }]);
    expect(out).toEqual({ fontSize: 23.6, color: 'red' });
  });
});
