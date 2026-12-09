import { useMemo, useState } from "react";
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
    <Link to={to} className={`ref-row mark-${mark}`}>
      <span className="ref-index" aria-hidden>
        {String(index).padStart(2, "0")}
      </span>
      <div className="ref-lines">
        <div className="ref-line ref-line-title">
          <span className="ref-title-group">
            <span className={`ref-kind kind-${kind}`}>{kind}</span>
            <span className="ref-title">{partName}</span>
          </span>
          <span className="ref-ratio">
            {filled}/{total}
          </span>
        </div>
        <div className="ref-line ref-meta">
          <span>{partNo}</span>
          {formNo ? (
            <>
              <span className="ref-dot" aria-hidden>
                ·
              </span>
              <span>{formNo}</span>
            </>
          ) : null}
        </div>
        <div className="ref-line ref-line-foot">
          <span className="ref-facts">{facts || "—"}</span>
          <span className={`ref-status mark-${mark}`}>{DOC_MARK_LABEL[mark]}</span>
        </div>
        <div className="ref-line ref-people">
          <span>自检人 {selfUser || "—"}</span>
          <span className="ref-dot" aria-hidden>
            ·
          </span>
          <span>
            {qcLabel} {qcUser || "—"}
          </span>
        </div>
      </div>
    </Link>
  );
}

function passMark(filter: StatusFilter, mark: DocMarkStatus): boolean {
  if (filter === "all") return true;
  return filter === mark;
}

export function MobileHome() {
  const { store, ready } = useStore();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const visibleDocs = useMemo(() => {
    if (!ready) return [] as Array<{ mark: DocMarkStatus }>;
    return [
      ...store.flows.filter((d) => isActivePartDoc(d.header.partName)).map((d) => ({ mark: docMark(d) })),
      ...store.structs
        .filter((d) => isActivePartDoc(d.header.partName))
        .map((d) => ({ mark: docMark(d) })),
      ...store.machs.map((d) => ({ mark: docMark(d) })),
    ];
  }, [store, ready]);

  const summary = useMemo(() => {
    return {
      total: visibleDocs.length,
      pending: visibleDocs.filter((d) => d.mark === "pending").length,
      ok: visibleDocs.filter((d) => d.mark === "ok").length,
      out: visibleDocs.filter((d) => d.mark === "out").length,
    };
  }, [visibleDocs]);

  const rows = useMemo(() => {
    const list: HomeRow[] = [];

    for (const d of store.flows) {
      if (!isActivePartDoc(d.header.partName)) continue;
      if (typeFilter !== "all" && typeFilter !== "flow") continue;
      if (!passMark(statusFilter, docMark(d))) continue;
      const { filled, total } = flowCheckProgress(d);
      const people = pickFlowPeople(d.steps);
      list.push({
        key: d.id,
        to: `/m/flow/${d.id}`,
        partName: d.header.partName,
        partNo: d.header.partNo,
        formNo: d.formNo,
        facts: factLine([
          d.header.orderNo && `订单 ${d.header.orderNo}`,
          d.header.prodDate && `日期 ${d.header.prodDate}`,
        ]),
        selfUser: people.selfUser,
        qcUser: people.qcUser,
        qcLabel: "专检人",
        filled,
        total,
        kind: "流程",
        mark: docMark(d),
      });
    }

    for (const d of store.structs) {
      if (!isActivePartDoc(d.header.partName)) continue;
      if (typeFilter !== "all" && typeFilter !== "struct") continue;
      if (!passMark(statusFilter, docMark(d))) continue;
      const { filled, total } = structCheckProgress(d);
      list.push({
        key: d.id,
        to: `/m/struct/${d.id}`,
        partName: d.header.partName,
        partNo: d.header.partNo,
        formNo: d.formNo,
        facts: factLine([
          d.header.orderNo && `订单 ${d.header.orderNo}`,
          d.inspectDate && `日期 ${d.inspectDate}`,
        ]),
        selfUser: DEFAULTS.operator,
        qcUser: formatQcPerson(d.inspector),
        qcLabel: "专检人",
        filled,
        total,
        kind: "结构",
        mark: docMark(d),
      });
    }

    for (const d of store.machs) {
      if (typeFilter !== "all" && typeFilter !== "mach") continue;
      if (!passMark(statusFilter, docMark(d))) continue;
      const { filled, total } = machCheckProgress(d);
      list.push({
        key: d.id,
        to: `/m/mach/${d.id}`,
        partName: d.header.partName,
        partNo: d.header.partNo,
        formNo: d.formNo,
        facts: factLine([
          d.header.orderNo && `订单 ${d.header.orderNo}`,
          d.header.processDate && `日期 ${d.header.processDate}`,
        ]),
        selfUser: d.operator?.trim() || DEFAULTS.operator,
        qcUser: formatQcPerson(d.inspector),
        qcLabel: "机加",
        filled,
        total,
        kind: "机加",
        mark: docMark(d),
      });
    }

    return list;
  }, [store.flows, store.structs, store.machs, typeFilter, statusFilter]);

  const typeCounts = useMemo(() => {
    const flowN = store.flows.filter((d) => isActivePartDoc(d.header.partName)).length;
    const structN = store.structs.filter((d) => isActivePartDoc(d.header.partName)).length;
    return {
      all: flowN + structN + store.machs.length,
      flow: flowN,
      struct: structN,
      mach: store.machs.length,
    };
  }, [store]);

  if (!ready) {
    return <div className="mobile-body empty">加载模板…</div>;
  }

  const empty = rows.length === 0;
  const stampNo = parseQcStamp(DEFAULTS.qcStamp).no;

  return (
    <div className="home-page">
      <header className="home-hero">
        <div className="home-hero-top">
          <div>
            <div className="home-title">检验单据</div>
            <div className="home-sub">选择零件开始填报</div>
          </div>
          <span className="home-stamp">专检 {stampNo}</span>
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
              onClick={() => setTypeFilter(key)}
            >
              {label}
              <em>{typeCounts[key]}</em>
            </button>
          ))}
        </nav>
      </header>

      <main className="home-sheet">
        <div className="home-pills" role="tablist" aria-label="完成状态">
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
              className={`home-pill ${statusFilter === key ? "on" : ""}`}
              onClick={() => setStatusFilter(key)}
            >
              {label} {n}
            </button>
          ))}
        </div>

        {empty ? <div className="empty-block">没有匹配的单据</div> : null}

        {empty ? null : (
          <div className="ref-list" role="list">
            {rows.map(({ key, ...row }, i) => (
              <DocRow key={key} index={i + 1} {...row} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
