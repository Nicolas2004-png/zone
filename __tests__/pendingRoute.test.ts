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

import { isConsentValid } from '../src/utils/consent';

describe('isConsentValid', () => {
  it('acepta solo la versión actual con fecha', () => {
    expect(isConsentValid(JSON.stringify({ version: 1, at: '2026-12-19T00:00:00Z' }), 1)).toBe(true);
    expect(isConsentValid(JSON.stringify({ version: 1, at: '2026-12-19T00:00:00Z' }), 2)).toBe(false);
    expect(isConsentValid(JSON.stringify({ version: 1 }), 1)).toBe(false);
  });
  it('rechaza vacío o dañado', () => {
    expect(isConsentValid(null)).toBe(false);
    expect(isConsentValid('')).toBe(false);
    expect(isConsentValid('no-es-json')).toBe(false);
  });
});
