/** 测量结果默认格数（与表头「检验数」无关） */
export const DEFAULT_READING_SLOTS = 5;

/**
 * 每条检验项的测量格数。
 * 默认 5；焊缝/外观等定性项为 1；含「N×」数量的按 N（上限 12）。
 * 不再读取表头检验数。
 */
export function readingSlotCount(requirement: string, contentOrProject = ""): number {
  const text = `${contentOrProject} ${requirement}`;
  if (/焊缝|外观|目视|探伤/.test(text)) return 1;
  if (/M\d+|通止|均布|EQS|螺孔/.test(text) && !/[ΦφφR]|开档|厚度|内径|圆弧/.test(text)) {
    return 1;
  }
  const multi = requirement.match(/(\d+)\s*[×xX]\s*(?:\(|[ΦφφR]|[\d.])/);
  if (multi) return Math.min(12, Math.max(1, Number(multi[1]) || 1));
  return DEFAULT_READING_SLOTS;
}

export function emptyReadings(n: number): string[] {
  return Array.from({ length: Math.max(1, n) }, () => "");
}

export function resizeReadings(readings: string[] | undefined, n: number): string[] {
  const cur = readings?.length ? [...readings] : [];
  if (cur.length === n) return cur;
  if (cur.length > n) return cur.slice(0, n);
  return [...cur, ...emptyReadings(n - cur.length)];
}

/** 有任意一格实测值即视为已填（表单常只填测量1） */
export function readingsFilled(readings: string[]): boolean {
  return readings.some((r) => r.trim() !== "");
}
