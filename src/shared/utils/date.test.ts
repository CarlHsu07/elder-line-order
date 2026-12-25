import { describe, expect, it } from 'vitest';
import { formatDateHeading, formatShortTime, getLocalDateKey } from './date';

describe('date utils', () => {
  it('getLocalDateKey 能格式化本地日期為 YYYY-MM-DD', () => {
    const sample = new Date(2026, 0, 5, 9, 8, 0);
    expect(getLocalDateKey(sample)).toBe('2026-01-05');
  });

  it('formatShortTime 能格式化為 24 小時制 HH:mm，無效日期回傳空字串', () => {
    const sample = new Date(2026, 11, 25, 7, 5, 0);
    expect(formatShortTime(sample.toISOString())).toBe('07:05');
    expect(formatShortTime('invalid-date')).toBe('');
  });

  it('formatDateHeading 能正確區分今天、昨天與一般日期含星期', () => {
    expect(formatDateHeading('2026-12-25', '2026-12-25')).toBe('今天');
    expect(formatDateHeading('2026-12-24', '2026-12-25')).toBe('昨天');
    // 跨月跨年昨天判斷
    expect(formatDateHeading('2025-12-31', '2026-01-01')).toBe('昨天');
    // 2026-12-23 為週三
    expect(formatDateHeading('2026-12-23', '2026-12-25')).toBe('12月23日 (週三)');
    // 格式不合法時安全回傳原字串
    expect(formatDateHeading('bad-date', '2026-12-25')).toBe('bad-date');
  });
});
