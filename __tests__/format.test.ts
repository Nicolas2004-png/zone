import { setLanguage } from '@/i18n';
import { formatCount, formatDayLabel, formatMessageTime, formatPresence, liveOnline, timeAgo } from '@/utils/format';

const NOW = new Date(2026, 11, 16, 15, 30, 0); // 16 dic 2026, 3:30 PM
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

beforeEach(() => setLanguage('es'));

describe('formatCount', () => {
  test.each([
    [0, '0'], [842, '842'], [999, '999'], [1000, '1K'], [1250, '1.2K'], [12500, '12.5K'],
    [999_999, '999K'], [1_000_000, '1M'], [3_400_000, '3.4M'],
  ])('%i → %s', (n, out) => expect(formatCount(n)).toBe(out));
});

describe('timeAgo', () => {
  test('español', () => {
    expect(timeAgo(ago(10_000), NOW)).toBe('Ahora');
    expect(timeAgo(ago(5 * MIN), NOW)).toBe('Hace 5 min');
    expect(timeAgo(ago(3 * HOUR), NOW)).toBe('Hace 3 h');
    expect(timeAgo(ago(2 * DAY), NOW)).toBe('Hace 2 d');
  });
  test('inglés y portugués', () => {
    setLanguage('en');
    expect(timeAgo(ago(5 * MIN), NOW)).toBe('5 min ago');
    setLanguage('pt');
    expect(timeAgo(ago(3 * HOUR), NOW)).toBe('Há 3 h');
  });
  test('una fecha futura nunca da negativos', () => {
    expect(timeAgo(new Date(NOW.getTime() + HOUR), NOW)).toBe('Ahora');
  });
});

describe('hora de mensajes y separadores', () => {
  test('hoy muestra la hora', () => expect(formatMessageTime(new Date(2026, 11, 16, 9, 5), NOW)).toBe('9:05 AM'));
  test('medianoche y mediodía', () => {
    expect(formatMessageTime(new Date(2026, 11, 16, 0, 0), NOW)).toBe('12:00 AM');
    expect(formatMessageTime(new Date(2026, 11, 16, 12, 30), NOW)).toBe('12:30 PM');
  });
  test('ayer', () => expect(formatMessageTime(new Date(2026, 11, 15, 22, 0), NOW)).toBe('Ayer'));
  test('etiqueta del día', () => {
    expect(formatDayLabel(new Date(2026, 11, 16, 8, 0), NOW)).toBe('Hoy');
    expect(formatDayLabel(new Date(2026, 11, 15, 8, 0), NOW)).toBe('Ayer');
    setLanguage('en');
    expect(formatDayLabel(new Date(2026, 11, 16, 8, 0), NOW)).toBe('Today');
    expect(formatDayLabel(new Date(2026, 11, 15, 8, 0), NOW)).toBe('Yesterday');
  });
});

describe('presencia', () => {
  const recent = () => new Date(Date.now() - MIN).toISOString();
  const stale = () => new Date(Date.now() - 10 * MIN).toISOString();
  test('en línea solo si el aviso es reciente', () => {
    expect(liveOnline(true, recent())).toBe(true);
    expect(liveOnline(true, stale())).toBe(false);
    expect(liveOnline(true, null)).toBe(false);
    expect(liveOnline(false, recent())).toBe(false);
  });
  test('texto', () => {
    expect(formatPresence(true, recent())).toBe('En línea');
    expect(formatPresence(true, stale())).toMatch(/^Activo hace/);
    expect(formatPresence(false, null)).toBe('');
  });
});
