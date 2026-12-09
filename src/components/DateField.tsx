import { useMemo, useState } from "react";
import { createPortal } from "react-dom";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toIso(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseIso(value: string) {
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function monthCells(cursor: Date) {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = Array.from({ length: first }, () => null);
  for (let day = 1; day <= count; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function DateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const selected = parseIso(value);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => selected ?? new Date());
  const today = toIso(new Date());
  const cells = useMemo(() => monthCells(cursor), [cursor]);

  const openPicker = () => {
    setCursor(selected ?? new Date());
    setOpen(true);
  };

  const pick = (day: Date) => {
    onChange(toIso(day));
    setOpen(false);
  };

  const root = typeof document === "undefined" ? null : document.getElementById("sheet-portal-root") ?? document.body;

  return (
    <>
      <button type="button" className="date-field" onClick={openPicker}>
        <span className={value ? "" : "is-empty"}>{value || "选择日期"}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      {open && root
        ? createPortal(
            <div className="date-picker-backdrop" onClick={() => setOpen(false)} role="presentation">
              <div
                className="date-picker"
                role="dialog"
                aria-modal="true"
                aria-label="选择日期"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="date-picker-head">
                  <button
                    type="button"
                    aria-label="上个月"
                    onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                  >
                    ‹
                  </button>
                  <strong>
                    {cursor.getFullYear()}年{cursor.getMonth() + 1}月
                  </strong>
                  <button
                    type="button"
                    aria-label="下个月"
                    onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                  >
                    ›
                  </button>
                </div>
                <div className="date-picker-week">
                  {WEEKDAYS.map((name) => (
                    <span key={name}>{name}</span>
                  ))}
                </div>
                <div className="date-picker-grid">
                  {cells.map((day, i) => {
                    if (!day) return <span key={`empty-${i}`} />;
                    const iso = toIso(day);
                    const cls = [
                      iso === value ? "is-selected" : "",
                      iso === today ? "is-today" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <button key={iso} type="button" className={cls} onClick={() => pick(day)}>
                        {day.getDate()}
                      </button>
                    );
                  })}
                </div>
                <div className="date-picker-foot">
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      setOpen(false);
                    }}
                  >
                    清除
                  </button>
                  <button type="button" onClick={() => pick(new Date())}>
                    今天
                  </button>
                </div>
              </div>
            </div>,
            root,
          )
        : null}
    </>
  );
}
