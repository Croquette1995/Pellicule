import {
  formatIsoDateFr,
  formatMonthYearFr,
  getTodayIsoDate,
  getWatchContextMeta,
  parseIsoDateLocal,
} from './date.utils';

describe('date.utils', () => {
  it('should parse valid YYYY-MM-DD dates and reject invalid ones', () => {
    const parsed = parseIsoDateLocal('2026-11-18');
    expect(parsed).toBeInstanceOf(Date);
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(10);
    expect(parsed?.getDate()).toBe(18);

    expect(parseIsoDateLocal('2026-02-31')).toBeNull();
    expect(parseIsoDateLocal('invalid')).toBeNull();
  });

  it('should format dates and month-year headers in French', () => {
    expect(formatIsoDateFr('2026-11-18')).toContain('novembre');
    expect(formatIsoDateFr('2026-11-18')).toContain('2026');
    expect(formatMonthYearFr('2026-11-18')).toBe('Novembre 2026');
  });

  it('should format today ISO date reliably', () => {
    const sample = new Date(2026, 2, 5); // 5 mars 2026
    expect(getTodayIsoDate(sample)).toBe('2026-03-05');
  });

  it('should return context metadata with fallback to other', () => {
    expect(getWatchContextMeta('cinema').label).toBe('En salle');
    expect(getWatchContextMeta('festival').label).toBe('Festival');
    expect(getWatchContextMeta(undefined).value).toBe('other');
  });
});
