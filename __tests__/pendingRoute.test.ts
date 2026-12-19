import { startup } from '../src/utils/pendingRoute';

describe('startup', () => {
  beforeEach(() => startup.reset());
  it('guarda el destino hasta que termina el arranque', () => {
    expect(startup.isDone()).toBe(false);
    startup.setPending('/chat/x');
    expect(startup.finish()).toBe('/chat/x');
    expect(startup.isDone()).toBe(true);
    expect(startup.finish()).toBeNull();
  });
  it('sin destino pendiente devuelve null', () => {
    expect(startup.finish()).toBeNull();
  });
});
