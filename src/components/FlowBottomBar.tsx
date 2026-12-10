import type { Judgment } from "../types";

export function FlowBottomBar({
  problemCount,
  judgment,
  disabled,
  progress,
  onProblems,
  onJudge,
  okLabel = "判定合格",
  outLabel = "判定不合格",
}: {
  /** 传入时显示「问题」次要按钮 */
  problemCount?: number;
  judgment: Judgment;
  disabled?: boolean;
  progress?: string;
  onProblems?: () => void;
  onJudge: (v: "合格" | "不合格") => void;
  okLabel?: string;
  outLabel?: string;
}) {
  const showProblems = typeof onProblems === "function";

  return (
    <div
      className={`sticky-cta flow-bottom-bar${showProblems ? " has-problems" : " no-problems"}`}
    >
      {showProblems ? (
        <button
          type="button"
          className="flow-bar-btn is-secondary"
          onClick={onProblems}
        >
          <span className="flow-bar-label">问题</span>
          {(problemCount ?? 0) > 0 ? (
            <span className="flow-bar-badge">{problemCount}</span>
          ) : null}
        </button>
      ) : null}
      <button
        type="button"
        className={`flow-bar-btn is-ok${judgment === "合格" ? " is-on" : ""}`}
        disabled={disabled}
        aria-pressed={judgment === "合格"}
        onClick={() => onJudge("合格")}
      >
        <span className="flow-bar-stack">
          <span>{okLabel}</span>
          {disabled && progress ? (
            <span className="flow-bar-progress">{progress}</span>
          ) : null}
        </span>
      </button>
      <button
        type="button"
        className={`flow-bar-btn is-bad${judgment === "不合格" ? " is-on" : ""}`}
        disabled={disabled}
        aria-pressed={judgment === "不合格"}
        onClick={() => onJudge("不合格")}
      >
        {outLabel}
      </button>
    </div>
  );
}
