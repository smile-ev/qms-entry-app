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
      <button type="button" className="collapse-head" onClick={onToggle}>
        <div className="collapse-head-main">
          <div className="collapse-title">{title}</div>
          {!open && summary ? <div className="collapse-summary">{summary}</div> : null}
        </div>
        <span className="collapse-chevron" aria-hidden>
          {open ? "收起" : "展开"}
        </span>
      </button>
      {open ? <div className="collapse-body">{children}</div> : null}
    </section>
  );
}
