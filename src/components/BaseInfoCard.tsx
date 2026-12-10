import { useState } from "react";

export type BaseInfoFact = {
  label: string;
  value: string;
  /** 首件/关重件等标记 */
  tag?: boolean;
};

export function BaseInfoCard({
  title,
  subtitle,
  facts = [],
  onEdit,
  /** 列表上滑后由外层控制为收起态 */
  compact = false,
}: {
  title: string;
  subtitle: string;
  facts?: BaseInfoFact[];
  onEdit: () => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const fields = facts.filter((f) => !f.tag);
  const tags = facts.filter((f) => f.tag && f.value);
  const hasDetail = fields.length > 0 || tags.length > 0;
  const showDetails = hasDetail && open && !compact;
  const showToggle = hasDetail && !compact;

  return (
    <section
      className={`form-block base-info-card${showDetails ? " is-open" : " is-collapsed"}${
        compact ? " is-compact" : ""
      }`}
    >
      <div
        className="base-info-head is-clickable"
        role="button"
        tabIndex={0}
        onClick={onEdit}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onEdit();
          }
        }}
      >
        <div className="base-info-main">
          <div className="base-info-title">{title}</div>
          <div className="base-info-sub">{subtitle}</div>
        </div>
        <span className="base-info-edit" aria-hidden>
          编辑
        </span>
      </div>

      {showToggle ? (
        <button
          type="button"
          className={`base-info-toggle${open ? " is-open" : ""}`}
          aria-expanded={open}
          aria-label={open ? "收起基本信息" : "展开基本信息"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="base-info-chevron" aria-hidden />
        </button>
      ) : null}

      {showDetails ? (
        <div className="base-info-details">
          {fields.length ? (
            <dl className="base-info-grid">
              {fields.map((f) => (
                <div key={`${f.label}-${f.value}`} className="base-info-cell">
                  <dt className="base-info-label">{f.label}</dt>
                  <dd className={`base-info-value${f.value ? "" : " is-empty"}`}>
                    {f.value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {tags.length ? (
            <div className="base-info-tags">
              {tags.map((t) => (
                <span key={t.value} className="base-info-tag">
                  {t.value}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
