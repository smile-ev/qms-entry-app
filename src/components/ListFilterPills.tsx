export type ListFilterKey = "all" | "pending" | "out";

export function ListFilterPills({
  value,
  onChange,
  counts,
  outLabel = "超差",
}: {
  value: ListFilterKey;
  onChange: (v: ListFilterKey) => void;
  counts: { all: number; pending: number; out: number };
  outLabel?: string;
}) {
  const items: Array<[ListFilterKey, string, number]> = [
    ["all", "全部", counts.all],
    ["pending", "待完成", counts.pending],
    ["out", outLabel, counts.out],
  ];

  return (
    <div className="list-filter-pills" role="tablist" aria-label="检测项筛选">
      {items.map(([key, label, n]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          className={`list-filter-pill${value === key ? " on" : ""}`}
          onClick={() => onChange(key)}
        >
          {label} {n}
        </button>
      ))}
    </div>
  );
}
