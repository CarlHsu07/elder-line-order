const WEEKDAY_LABELS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'] as const;

/**
 * 取得本地時區的 YYYY-MM-DD 日期鍵
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 將 ISO 時間字串格式化為本地 24 小時制 HH:mm
 */
export function formatShortTime(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  const hours = String(parsed.getHours()).padStart(2, '0');
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function parseLocalDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * 將 YYYY-MM-DD 轉換為易讀的群組標題（今天、昨天、M月D日 (週X)）
 */
export function formatDateHeading(
  dateKey: string,
  todayKey: string = getLocalDateKey(),
): string {
  if (dateKey === todayKey) {
    return '今天';
  }

  const todayDate = parseLocalDateKey(todayKey);
  if (todayDate) {
    const yesterday = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      todayDate.getDate() - 1,
    );
    if (dateKey === getLocalDateKey(yesterday)) {
      return '昨天';
    }
  }

  const targetDate = parseLocalDateKey(dateKey);
  if (!targetDate) {
    return dateKey;
  }

  const weekday = WEEKDAY_LABELS[targetDate.getDay()] ?? '';
  return `${targetDate.getMonth() + 1}月${targetDate.getDate()}日 (${weekday})`;
}
