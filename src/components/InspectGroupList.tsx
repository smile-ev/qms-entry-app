import { useMemo, useState, type ReactNode } from "react";

const GROUP_SIZE = 5;

function chunkItems<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    groups.push(items.slice(i, i + size));
  }
  return groups;
}

function rangeLabel(start: number, end: number) {
  return `${String(start).padStart(2, "0")}–${String(end).padStart(2, "0")}`;
}

export function InspectGroupList<T>({
  items,
  renderItem,
  getKey,
  isDone,
}: {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  getKey?: (item: T, index: number) => string | number;
  /** 该项是否已完成；用于组头统计 */
  isDone: (item: T, index: number) => boolean;
}) {
  const groups = useMemo(() => chunkItems(items, GROUP_SIZE), [items]);
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({ 0: true });

  if (items.length <= GROUP_SIZE) {
    return (
      <div className="inspect-list inspect-list-dense">
        {items.map((item, i) => (
          <div key={getKey?.(item, i) ?? i}>{renderItem(item, i)}</div>
        ))}
      </div>
    );
  }

  return (
    <div className="inspect-groups">
      {groups.map((group, gi) => {
        const start = gi * GROUP_SIZE + 1;
        const end = gi * GROUP_SIZE + group.length;
        const open = openMap[gi] ?? false;
        const doneCount = group.filter((item, j) => isDone(item, gi * GROUP_SIZE + j)).length;
        const pendingCount = group.length - doneCount;
        return (
          <section
            key={`group-${start}-${end}`}
            className={`inspect-group${open ? " is-open" : ""}`}
          >
            <button
              type="button"
              className="inspect-group-head"
              aria-expanded={open}
              onClick={() => setOpenMap((m) => ({ ...m, [gi]: !open }))}
            >
              <span className="inspect-group-title">
                {rangeLabel(start, end)}
                <em className="inspect-group-meta">
                  <span className="is-done">完成 {doneCount}</span>
                  <span className="is-sep">·</span>
                  <span className="is-pending">未完成 {pendingCount}</span>
                </em>
              </span>
              <span className={`inspect-group-chevron${open ? " is-open" : ""}`} aria-hidden />
            </button>
            {open ? (
              <div className="inspect-list inspect-list-dense inspect-group-body">
                {group.map((item, j) => {
                  const index = gi * GROUP_SIZE + j;
                  return (
                    <div key={getKey?.(item, index) ?? index}>{renderItem(item, index)}</div>
                  );
                })}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
