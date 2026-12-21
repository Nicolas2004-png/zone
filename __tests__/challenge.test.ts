import { daysLeft, isActive } from '../src/utils/challenge';

const now = new Date('2026-12-20T12:00:00Z');

describe('retos', () => {
  it('cuenta los días que faltan', () => {
    expect(daysLeft('2026-12-27T12:00:00Z', now)).toBe(7);
    expect(daysLeft('2026-12-20T18:00:00Z', now)).toBe(1);
    expect(daysLeft('2026-12-19T12:00:00Z', now)).toBe(0);
  });
  it('sabe si está activo', () => {
    expect(isActive('2026-12-20T00:00:00Z', '2026-12-27T00:00:00Z', now)).toBe(true);
    expect(isActive('2026-12-21T00:00:00Z', '2026-12-27T00:00:00Z', now)).toBe(false);
    expect(isActive('2026-12-10T00:00:00Z', '2026-12-20T12:00:00Z', now)).toBe(false);
  });
});
