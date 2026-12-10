import type { ReactNode } from "react";

export function CollapseBlock({
  title,
  summary,
  open,
  onToggle,
  children,
  nested = false,
}: {
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  /** 弹层内嵌折叠，样式更轻 */
  nested?: boolean;
}) {
  return (
    <section
      className={`collapse-block ${nested ? "collapse-nested" : "form-block"} ${open ? "is-open" : ""}`.trim()}
    >
      <button
        type="button"
        className="collapse-head"
        onClick={onToggle}
        aria-expanded={open}
      >
        <div className="collapse-head-main">
          <div className="collapse-title">{title}</div>
        </div>
        {summary ? <span className="collapse-count">{summary}</span> : null}
      </button>
      <button
        type="button"
        className={`collapse-toggle${open ? " is-open" : ""}`}
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? `收起${title}` : `展开${title}`}
      >
        <span className="collapse-chevron" aria-hidden />
      </button>
      {open ? <div className="collapse-body">{children}</div> : null}
    </section>
  );
}
