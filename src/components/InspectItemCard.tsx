import type { ReactNode } from "react";
import type { ItemSpecStatus } from "../utils/spec";

export function colorJudgmentText(text: string): ReactNode {
  const parts = text.split(/(合格|不合格|正常|超差)/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    if (part === "合格" || part === "正常") {
      return (
        <span key={i} className="judg-ok">
          {part}
        </span>
      );
    }
    if (part === "不合格" || part === "超差") {
      return (
        <span key={i} className="judg-out">
          {part}
        </span>
      );
    }
    return part;
  });
}

export function InspectItemCard({
  index,
  title,
  requirement,
  reqLabel = "填报要求",
  lead,
  summary,
  markLabel,
  markValue,
  status,
  onFill,
  onDelete,
  dense = false,
  /** 列表不着色，状态只用灰色文字 */
  plain = false,
  /** 默认测量超差文案；流程卡等用合格/不合格 */
  labels = { ok: "正常", out: "超差", pending: "待完成" },
}: {
  /** 左侧序号，如 01 */
  index?: number;
  title: string;
  requirement: string;
  /** 列表中要求区的标题，突出优先级（dense 模式不展示） */
  reqLabel?: string;
  /** 第二行主信息，如问题简要描述 */
  lead?: string;
  summary?: string;
  /** 单独标出的结论标签，如「复检结论」；有值时不再显示右侧状态标签 */
  markLabel?: string;
  markValue?: string;
  status: ItemSpecStatus | "pending";
  onFill: () => void;
  onDelete?: () => void;
  /** 轻量清单行：不展示要求色块，便于快速扫项 */
  dense?: boolean;
  plain?: boolean;
  labels?: { ok?: string; out?: string; pending?: string };
}) {
  const hasMark = !!markLabel;
  const statusText =
    status === "out"
      ? labels.out ?? "超差"
      : status === "ok"
        ? labels.ok ?? "正常"
        : status === "pending"
          ? labels.pending ?? "待完成"
          : null;
  const tag =
    hasMark || !statusText ? null : plain ? (
      <span className="tag tag-plain">{statusText}</span>
    ) : status === "out" ? (
      <span className="tag tag-out">{statusText}</span>
    ) : status === "ok" ? (
      <span className="tag tag-ok">{statusText}</span>
    ) : (
      <span className="tag tag-pending">{statusText}</span>
    );

  const tone = plain
    ? "is-plain"
    : status === "out"
      ? "is-out"
      : status === "ok"
        ? "is-ok"
        : "is-pending";
  const markTone = status === "out" ? "is-out" : status === "ok" ? "is-ok" : "is-pending";

  return (
    <div
      className={`inspect-card is-clickable ${tone}${dense ? " is-dense" : ""}${
        typeof index === "number" ? " has-index" : ""
      }`}
      role="button"
      tabIndex={0}
      onClick={onFill}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onFill();
        }
      }}
    >
      <span className="inspect-card-rail" aria-hidden />
      {typeof index === "number" ? (
        <span className="inspect-card-index" aria-hidden>
          {String(index).padStart(2, "0")}
        </span>
      ) : null}
      <div className="inspect-card-body">
        <div className="inspect-card-title-row">
          <span className="inspect-card-title">{title}</span>
          <span className="inspect-card-side">
            {tag}
            {dense && onDelete ? (
              <button
                type="button"
                className="link-fill danger"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete();
                }}
              >
                删除
              </button>
            ) : null}
          </span>
        </div>
        {!dense && requirement ? (
          <div className="inspect-card-req-block">
            <div className="inspect-card-req-label">{reqLabel}</div>
            <div className="inspect-card-req" title={requirement}>
              {requirement}
            </div>
          </div>
        ) : null}
        {lead ? (
          <div className="inspect-card-lead">{plain ? lead : colorJudgmentText(lead)}</div>
        ) : null}
        {summary ? (
          <div className="inspect-card-vals">
            {plain ? summary : colorJudgmentText(summary)}
          </div>
        ) : null}
        {hasMark ? (
          <div className={`inspect-card-mark ${markTone}`}>
            <span className="inspect-card-mark-label">{markLabel}</span>
            <span className="inspect-card-mark-value">{markValue || "--"}</span>
          </div>
        ) : null}
      </div>
      {dense ? null : (
        <div className="inspect-card-actions">
          {onDelete ? (
            <button
              type="button"
              className="link-fill danger"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete();
              }}
            >
              删除
            </button>
          ) : null}
          <span className="link-fill" aria-hidden>
            填写
          </span>
        </div>
      )}
    </div>
  );
}
