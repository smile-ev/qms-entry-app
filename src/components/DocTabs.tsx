export type DocTab = "header" | "checks";

export function DocTabs({
  tab,
  onChange,
  checkFilled,
  checkTotal,
}: {
  tab: DocTab;
  onChange: (t: DocTab) => void;
  checkFilled?: number;
  checkTotal?: number;
}) {
  return (
    <div className="seg doc-seg" role="tablist" aria-label="表头或检查项">
      <button
        type="button"
        role="tab"
        aria-selected={tab === "header"}
        className={tab === "header" ? "on" : ""}
        onClick={() => onChange("header")}
      >
        表头
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "checks"}
        className={tab === "checks" ? "on" : ""}
        onClick={() => onChange("checks")}
      >
        检查项
        {typeof checkFilled === "number" && typeof checkTotal === "number" ? (
          <span className="seg-count">
            {checkFilled}/{checkTotal}
          </span>
        ) : null}
      </button>
    </div>
  );
}
