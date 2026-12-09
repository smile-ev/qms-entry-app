import type { Judgment } from "../types";

export function JudgmentChips({
  value,
  onChange,
  label,
  optionLabels,
}: {
  value: Judgment;
  onChange: (v: Judgment) => void;
  label?: string;
  /** 按钮展示文案；存值仍是「合格 / 不合格」 */
  optionLabels?: { ok?: string; out?: string };
}) {
  return (
    <div className="field">
      {label ? <label>{label}</label> : null}
      <div className="judge-toggle">
        {(["合格", "不合格"] as const).map((opt) => {
          const active = value === opt;
          const text =
            opt === "合格" ? optionLabels?.ok ?? opt : optionLabels?.out ?? opt;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              className={`judge-btn ${active ? "on" : ""} ${opt === "不合格" ? "bad" : ""}`}
              onClick={() => onChange(active ? "" : opt)}
            >
              {text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
