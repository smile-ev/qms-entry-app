import { useMemo, useRef, useState, type TouchEvent } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { DEFAULTS } from "../../utils/defaults";
import {
  DOC_MARK_LABEL,
  docMark,
  flowCheckProgress,
  machCheckProgress,
  structCheckProgress,
  type DocMarkStatus,
} from "../../utils/progress";
import { parseQcStamp } from "../../utils/stamp";
import { isActivePartDoc } from "../../utils/visibility";

type TypeFilter = "all" | "flow" | "struct" | "mach";
type StatusFilter = "all" | "pending" | "ok" | "out";

const TYPE_ORDER: TypeFilter[] = ["all", "flow", "struct", "mach"];
const STATUS_ORDER: StatusFilter[] = ["all", "pending", "ok", "out"];

type HomeRow = {
  key: string;
  to: string;
  partName: string;
  partNo: string;
  formNo: string;
  facts: string;
  selfUser: string;
  qcUser: string;
  qcLabel: string;
  filled: number;
  total: number;
  kind: string;
  mark: DocMarkStatus;
};

function factLine(parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" · ");
}

function formatQcPerson(name?: string, stamp?: string) {
  const who = name?.trim() || DEFAULTS.inspector;
  const { raw } = parseQcStamp(stamp || DEFAULTS.qcStamp);
  return `${who}（${raw}）`;
}

function pickFlowPeople(steps: Array<{ selfUser?: string; qcUser?: string; qcStamp?: string }>) {
  const selfUser =
    steps.find((s) => s.selfUser?.trim())?.selfUser?.trim() || DEFAULTS.operator;
  const step = steps.find((s) => s.qcUser?.trim()) || steps.find((s) => s.qcStamp?.trim());
  const qcUser = formatQcPerson(step?.qcUser, step?.qcStamp);
  return { selfUser, qcUser };
}

function DocRow({
  index,
  to,
  partName,
  partNo,
  formNo,
  facts,
  selfUser,
  qcUser,
  qcLabel,
  filled,
  total,
  kind,
  mark,
}: Omit<HomeRow, "key"> & { index: number }) {
  return (
    <Link to={to} className={`ref-card mark-${mark}`}>
      <div className="ref-card-head">
        <div className="ref-card-title-row">
          <span className="ref-index">{String(index).padStart(2, "0")}</span>
          <span className={`ref-kind kind-${kind}`}>{kind}</span>
          <span className="ref-title">{partName}</span>
        </div>
        <span className={`ref-status-badge mark-${mark}`}>{DOC_MARK_LABEL[mark]}</span>
      </div>

      <div className="ref-card-body">
        <div className="ref-kv">
          <span className="ref-k">图号</span>
          <span className="ref-v ref-v-pair">
            <span>{partNo || "—"}</span>
            {formNo ? (
              <>
                <span className="ref-dot">·</span>
                <span className="ref-k">表号</span>
                <span>{formNo}</span>
              </>
            ) : null}
          </span>
        </div>
        <div className="ref-kv">
          <span className="ref-k">订单</span>
          <span className="ref-v">{facts || "—"}</span>
        </div>
        <div className="ref-kv">
          <span className="ref-k">人员</span>
          <span className="ref-v">
            自检 {selfUser || "—"} · {qcLabel} {qcUser || "—"}
          </span>
        </div>
      </div>

      <div className="ref-card-foot">
        <span className="ref-foot-meta">进度 {filled}/{total}</span>
      </div>
    </Link>
  );
}

function passMark(filter: StatusFilter, mark: DocMarkStatus): boolean {
  if (filter === "all") return true;
  return filter === mark;
}

function matchSearch(row: HomeRow, q: string): boolean {
  if (!q) return true;
  const hay = [row.partName, row.partNo, row.formNo, row.facts, row.kind, row.selfUser, row.qcUser]
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

export function MobileHome() {
  const { store, ready } = useStore();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [slideDir, setSlideDir] = useState<"left" | "right">("right");
  const [slideKey, setSlideKey] = useState(0);
  const typeIdxRef = useRef(0);
  const statusIdxRef = useRef(0);
  const sheetRef = useRef<HTMLElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const searchQ = query.trim().toLowerCase();

  const playSlide = (next: number, prev: number) => {
    if (next === prev) return;
    setSlideDir(next > prev ? "left" : "right");
    setSlideKey((k) => k + 1);
    if (sheetRef.current) sheetRef.current.scrollTop = 0;
  };

  const changeType = (key: TypeFilter) => {
    const next = TYPE_ORDER.indexOf(key);
    playSlide(next, typeIdxRef.current);
    typeIdxRef.current = next;
    setTypeFilter(key);
  };

  const changeStatus = (key: StatusFilter) => {
    const next = STATUS_ORDER.indexOf(key);
    playSlide(next, statusIdxRef.current);
    statusIdxRef.current = next;
    setStatusFilter(key);
  };

  const onSheetTouchStart = (e: TouchEvent<HTMLElement>) => {
    const t = e.changedTouches[0];
    if (!t) return;
    swipeRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };

  const onSheetTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const dt = Date.now() - start.t;
    if (dt > 600) return;
    if (Math.abs(dx) < 56) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.2) return;

    const cur = statusIdxRef.current;
    // 左滑 → 下一个状态；右滑 → 上一个状态
    const next = dx < 0 ? Math.min(cur + 1, STATUS_ORDER.length - 1) : Math.max(cur - 1, 0);
    if (next === cur) return;
    changeStatus(STATUS_ORDER[next]);
  };

  const allRows = useMemo(() => {
    if (!ready) return [] as Array<HomeRow & { type: Exclude<TypeFilter, "all"> }>;
    const list: Array<HomeRow & { type: Exclude<TypeFilter, "all"> }> = [];

    for (const d of store.flows) {
      if (!isActivePartDoc(d.header.partName)) continue;
      const { filled, total } = flowCheckProgress(d);
      const people = pickFlowPeople(d.steps);
      list.push({
        key: d.id,
        to: `/m/flow/${d.id}`,
        partName: d.header.partName,
        partNo: d.header.partNo,
        formNo: d.formNo,
        facts: factLine([
          d.header.orderNo,
          d.header.prodDate && `日期 ${d.header.prodDate}`,
        ]),
        selfUser: people.selfUser,
        qcUser: people.qcUser,
        qcLabel: "专检人",
        filled,
        total,
        kind: "流程",
        mark: docMark(d),
        type: "flow",
      });
    }

    for (const d of store.structs) {
      if (!isActivePartDoc(d.header.partName)) continue;
      const { filled, total } = structCheckProgress(d);
      list.push({
        key: d.id,
        to: `/m/struct/${d.id}`,
        partName: d.header.partName,
        partNo: d.header.partNo,
        formNo: d.formNo,
        facts: factLine([
          d.header.orderNo,
          d.inspectDate && `日期 ${d.inspectDate}`,
        ]),
        selfUser: DEFAULTS.operator,
        qcUser: formatQcPerson(d.inspector),
        qcLabel: "专检人",
        filled,
        total,
        kind: "结构",
        mark: docMark(d),
        type: "struct",
      });
    }

    for (const d of store.machs) {
      const { filled, total } = machCheckProgress(d);
      list.push({
        key: d.id,
        to: `/m/mach/${d.id}`,
        partName: d.header.partName,
        partNo: d.header.partNo,
        formNo: d.formNo,
        facts: factLine([
          d.header.orderNo,
          d.header.processDate && `日期 ${d.header.processDate}`,
        ]),
        selfUser: d.operator?.trim() || DEFAULTS.operator,
        qcUser: formatQcPerson(d.inspector),
        qcLabel: "机加",
        filled,
        total,
        kind: "机加",
        mark: docMark(d),
        type: "mach",
      });
    }

    return list;
  }, [store.flows, store.structs, store.machs, ready]);

  const searchedRows = useMemo(
    () => allRows.filter((row) => matchSearch(row, searchQ)),
    [allRows, searchQ],
  );

  const typeCounts = useMemo(() => {
    const flowN = searchedRows.filter((d) => d.type === "flow").length;
    const structN = searchedRows.filter((d) => d.type === "struct").length;
    const machN = searchedRows.filter((d) => d.type === "mach").length;
    return {
      all: searchedRows.length,
      flow: flowN,
      struct: structN,
      mach: machN,
    };
  }, [searchedRows]);

  const typedRows = useMemo(
    () => searchedRows.filter((d) => typeFilter === "all" || d.type === typeFilter),
    [searchedRows, typeFilter],
  );

  const summary = useMemo(() => {
    return {
      total: typedRows.length,
      pending: typedRows.filter((d) => d.mark === "pending").length,
      ok: typedRows.filter((d) => d.mark === "ok").length,
      out: typedRows.filter((d) => d.mark === "out").length,
    };
  }, [typedRows]);

  const rows = useMemo(
    () => typedRows.filter((d) => passMark(statusFilter, d.mark)),
    [typedRows, statusFilter],
  );

  if (!ready) {
    return <div className="mobile-body empty">加载模板…</div>;
  }

  const empty = rows.length === 0;

  return (
    <div className="home-page">
      <header className="home-filter-bar">
        <div className="home-hero">
          <label className="search-box home-search-box">
            <span className="sr-only">搜索单据</span>
            <input
              type="search"
              value={query}
              placeholder="搜索名称、图号、订单…"
              enterKeyHint="search"
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <nav className="home-tabs" aria-label="单据类型">
          {(
            [
              ["all", "全部"],
              ["flow", "流程卡"],
              ["struct", "结构"],
              ["mach", "机加"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`home-tab ${typeFilter === key ? "on" : ""}`}
              onClick={() => changeType(key)}
            >
              {label}
              <em>{typeCounts[key]}</em>
            </button>
          ))}
        </nav>
        <div className="home-status-tabs" role="tablist" aria-label="完成状态">
          {(
            [
              ["all", "全部", summary.total],
              ["pending", "待完成", summary.pending],
              ["ok", "合格", summary.ok],
              ["out", "不合格", summary.out],
            ] as const
          ).map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={statusFilter === key}
              className={`home-status-tab ${statusFilter === key ? "on" : ""}`}
              onClick={() => changeStatus(key)}
            >
              {label}
              <em>{n}</em>
            </button>
          ))}
        </div>
      </header>

      <main
        className="home-sheet"
        ref={sheetRef}
        onTouchStart={onSheetTouchStart}
        onTouchEnd={onSheetTouchEnd}
      >
        <div
          key={slideKey}
          className={`home-sheet-pane slide-${slideDir}`}
        >
          {empty ? <div className="empty-block">没有匹配的单据</div> : null}

          {empty ? null : (
            <div className="ref-list" role="list">
              {rows.map(({ key, ...row }, i) => (
                <DocRow key={key} index={i + 1} {...row} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
