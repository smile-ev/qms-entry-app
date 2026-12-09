import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BaseInfoCard } from "../../components/BaseInfoCard";
import { InspectItemCard, colorJudgmentText } from "../../components/InspectItemCard";
import { ItemSheet } from "../../components/ItemSheet";
import { JudgmentChips } from "../../components/JudgmentChips";
import { SaveBar } from "../../components/SaveBar";
import { toast } from "../../components/Toast";
import { useStore } from "../../context/StoreContext";
import type { MachDoc, MachItem } from "../../types";
import { applyMachDefaults, finalizeMachForSave } from "../../utils/defaults";
import { machItemFilled } from "../../utils/progress";
import { formatReadingSummary, readingOutOfSpec, readingsSpecStatus } from "../../utils/spec";

function machStatus(it: MachItem): "pending" | "ok" | "out" {
  const a = readingsSpecStatus(it.requirement, it.actualReadings);
  const b = readingsSpecStatus(it.requirement, it.recheckReadings);
  if (a === "out" || b === "out") return "out";
  if (b === "empty") return "pending";
  return "ok";
}

export function MobileMachDoc() {
  const { id } = useParams();
  const nav = useNavigate();
  const { getMach, updateMach, ready } = useStore();
  const src = id ? getMach(id) : undefined;
  const [doc, setDoc] = useState<MachDoc | null>(null);
  const [sheetIdx, setSheetIdx] = useState<number | null>(null);
  const [baseEdit, setBaseEdit] = useState(false);
  const [actualOpen, setActualOpen] = useState(false);

  useEffect(() => {
    if (src) setDoc(applyMachDefaults(structuredClone(src)));
  }, [src?.id, src?.updatedAt]);

  useEffect(() => {
    if (sheetIdx != null) setActualOpen(false);
  }, [sheetIdx]);

  const sheetItem = sheetIdx != null ? doc?.items[sheetIdx] : undefined;
  const filledCount = useMemo(() => doc?.items.filter(machItemFilled).length ?? 0, [doc]);
  const outCount = useMemo(
    () => doc?.items.filter((it) => machStatus(it) === "out").length ?? 0,
    [doc],
  );
  if (!ready) return <div className="mobile-body empty">加载中…</div>;
  if (!doc) {
    return (
      <div className="mobile-body empty">
        未找到单据 <Link to="/m">返回</Link>
      </div>
    );
  }

  const allDone = filledCount >= doc.items.length && doc.items.length > 0;
  const save = () => {
    if (!allDone) {
      toast(`还有 ${doc.items.length - filledCount} 项未完成，不能保存`);
      return;
    }
    updateMach(finalizeMachForSave(doc));
    toast("已保存");
    nav("/m");
  };

  const persistMach = (next: MachDoc = doc) => {
    setDoc(next);
    updateMach(next);
  };

  const h = doc.header;
  const baseFacts = [
    { label: "订单", value: h.orderNo },
    { label: "日期", value: h.processDate },
    { label: "追溯", value: h.traceNo },
    h.isFirst ? { label: "首件", value: "首件", tag: true } : null,
    h.isCritical ? { label: "关重件", value: "关重件", tag: true } : null,
  ].filter(Boolean) as Array<{ label: string; value: string; tag?: boolean }>;

  return (
    <>
      <header className="mobile-top doc-mini">
        <div className="row between">
          <Link to="/m" className="btn ghost sm">
            ← 返回
          </Link>
          <span className={`badge progress-badge ${outCount ? "danger" : ""}`}>
            {outCount ? `超差 ${outCount}` : `已填 ${filledCount}/${doc.items.length}`}
          </span>
        </div>
      </header>

      <main className="mobile-body tight-body form-page">
        <BaseInfoCard
          title={h.partName}
          subtitle={`${h.partNo} · ${doc.formNo}`}
          facts={baseFacts}
          onEdit={() => setBaseEdit(true)}
        />

        <section className="form-block">
          <div className="section-head row between">
            <span>检测项目</span>
            <span className="section-head-meta">
              {filledCount}/{doc.items.length}
            </span>
          </div>
          <div className="inspect-list inspect-list-dense">
            {doc.items.map((it, i) => {
              const status = machStatus(it);
              const summary = [
                formatReadingSummary(it.actualReadings, "加工实测") || "待实测",
                formatReadingSummary(it.recheckReadings, "复测") || "待复测",
                it.roughness.trim() ? `粗糙度 ${it.roughness.trim()}` : "",
              ]
                .filter(Boolean)
                .join("　");
              return (
                <InspectItemCard
                  key={it.seq}
                  dense
                  title={`${it.seq} ${it.content}`}
                  requirement={it.requirement}
                  summary={summary}
                  status={status}
                  labels={{ ok: "正常", out: "超差", pending: "待完成" }}
                  onFill={() => setSheetIdx(i)}
                />
              );
            })}
          </div>
        </section>

        <section className="form-block">
          <div className="section-head">完工判定</div>
          <JudgmentChips
            value={doc.inspectorJudgment}
            onChange={(inspectorJudgment) => setDoc({ ...doc, inspectorJudgment })}
            optionLabels={{ ok: "检验合格", out: "检验不合格" }}
          />
        </section>
      </main>

      <SaveBar
        onSave={save}
        label="保存机加记录"
        disabled={!allDone}
        hint={allDone ? undefined : `请完成全部检测项（${filledCount}/${doc.items.length}）后再保存`}
      />

      <ItemSheet
        open={baseEdit}
        from="bottom"
        stickyDone
        title="编辑基础信息"
        statusLabel="完成"
        onClose={() => setBaseEdit(false)}
        onDone={() => setBaseEdit(false)}
      >
        <div className="stack form-stack">
          <div className="kv-grid">
            <div className="kv">
              <span className="k">零件名称</span>
              <span className="v">{h.partName}</span>
            </div>
            <div className="kv">
              <span className="k">零件图号</span>
              <span className="v">{h.partNo}</span>
            </div>
          </div>
          <div className="form-rows">
            <div className="form-row">
              <div className="field">
                <label>订单号</label>
                <input
                  value={h.orderNo}
                  onChange={(e) => setDoc({ ...doc, header: { ...h, orderNo: e.target.value } })}
                />
              </div>
              <div className="field">
                <label>加工日期</label>
                <input
                  type="date"
                  value={h.processDate}
                  onChange={(e) => setDoc({ ...doc, header: { ...h, processDate: e.target.value } })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>可追溯性编号</label>
                <input
                  value={h.traceNo}
                  onChange={(e) => setDoc({ ...doc, header: { ...h, traceNo: e.target.value } })}
                />
              </div>
              <div className="field">
                <label>表号</label>
                <input className="readonly" value={doc.formNo} readOnly />
              </div>
            </div>
            <div className="form-row">
              <label className="toggle-line">
                <span>首件</span>
                <input
                  type="checkbox"
                  checked={h.isFirst}
                  onChange={(e) => setDoc({ ...doc, header: { ...h, isFirst: e.target.checked } })}
                />
              </label>
              <label className="toggle-line">
                <span>关重件</span>
                <input
                  type="checkbox"
                  checked={h.isCritical}
                  onChange={(e) => setDoc({ ...doc, header: { ...h, isCritical: e.target.checked } })}
                />
              </label>
            </div>
          </div>
        </div>
      </ItemSheet>

      <ItemSheet
        open={sheetIdx != null && !!sheetItem}
        title={sheetItem ? sheetItem.content : ""}
        subtitle={sheetItem?.requirement}
        contentLabel="图纸技术要求"
        emphasizeReq
        statusLabel="完成"
        stickyDone
        itemIndex={sheetIdx ?? undefined}
        itemCount={doc.items.length}
        onClose={() => setSheetIdx(null)}
        onDone={() => {
          persistMach(doc);
          setSheetIdx(null);
        }}
      >
        {sheetItem && sheetIdx != null ? (
          <div className="stack form-stack qc-compact">
            <div className={`self-ref${actualOpen ? " is-open" : ""}`}>
              <button
                type="button"
                className="self-ref-summary"
                aria-expanded={actualOpen}
                onClick={() => setActualOpen((v) => !v)}
              >
                <span className="self-ref-text">
                  {colorJudgmentText(
                    [
                      `加工实测 ${sheetItem.actualReadings[0]?.trim() || "--"}`,
                      readingOutOfSpec(sheetItem.requirement, sheetItem.actualReadings[0] || "")
                        ? "超差"
                        : sheetItem.actualReadings[0]?.trim()
                          ? "正常"
                          : "",
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  )}
                </span>
                <span className="self-ref-hint">{actualOpen ? "收起" : "详情"}</span>
              </button>
              {actualOpen ? (
                <dl className="self-flat-grid self-ref-detail">
                  <div className="self-flat-cell self-flat-cell-wide">
                    <dt>加工者实测</dt>
                    <dd>
                      {sheetItem.actualReadings[0]?.trim() || "--"}
                      {readingOutOfSpec(sheetItem.requirement, sheetItem.actualReadings[0] || "")
                        ? "（超差）"
                        : ""}
                    </dd>
                  </div>
                </dl>
              ) : null}
            </div>
            <div className="field">
              <label>
                复测
                {readingOutOfSpec(sheetItem.requirement, sheetItem.recheckReadings[0] || "") ? (
                  <span className="reading-out-tip">超差</span>
                ) : null}
              </label>
              <input
                value={sheetItem.recheckReadings[0] || ""}
                placeholder="复测值"
                inputMode="decimal"
                onChange={(e) => {
                  const items = [...doc.items];
                  items[sheetIdx] = { ...items[sheetIdx], recheckReadings: [e.target.value] };
                  setDoc({ ...doc, items });
                }}
              />
            </div>
            <div className="field">
              <label>粗糙度 Ra</label>
              <input
                value={sheetItem.roughness}
                placeholder="如 6.3"
                inputMode="decimal"
                onChange={(e) => {
                  const items = [...doc.items];
                  items[sheetIdx] = { ...items[sheetIdx], roughness: e.target.value };
                  setDoc({ ...doc, items });
                }}
              />
            </div>
          </div>
        ) : null}
      </ItemSheet>
    </>
  );
}
