function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function todayDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 统一时间格式：yyyy-MM-dd HH:mm */
export function formatDateTime(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function nowLocalInput(): string {
  return formatDateTime(new Date());
}

/** 把旧版 datetime-local（含 T）或杂格式规范成 yyyy-MM-dd HH:mm */
export function normalizeDateTime(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "";
  const m = s.match(
    /^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::\d{2})?)?/,
  );
  if (!m) return s;
  const date = m[1];
  if (!m[2]) return date;
  return `${date} ${pad(Number(m[2]))}:${pad(Number(m[3]))}`;
}
