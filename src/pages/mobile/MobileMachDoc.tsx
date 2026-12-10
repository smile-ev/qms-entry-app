import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BaseInfoCard } from "../../components/BaseInfoCard";
import { DateField } from "../../components/DateField";
import { DetailFormShell } from "../../components/DetailFormShell";
import { InspectGroupList } from "../../components/InspectGroupList";
import { InspectItemCard, colorJudgmentText } from "../../components/InspectItemCard";
import { ItemSheet } from "../../components/ItemSheet";
import { ReadingGrid } from "../../components/ReadingGrid";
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

  useEffect(() => {
    if (src) setDoc(applyMachDefaults(structuredClone(src)));
  }, [src?.id, src?.updatedAt]);

  const sheetItem = sheetIdx != null ? doc?.items[sheetIdx] : undefined;
  const filledCount = useMemo(() => doc?.items.filter(machItemFilled).length ?? 0, [doc]);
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
        <div className="doc-mini-bar">
          <Link to="/m" className="btn ghost sm">
            ← 返回
          </Link>
          <div className="doc-mini-title">{h.partName}</div>
        </div>
      </header>

      <DetailFormShell
        sectionTitle="检测项目"
        sectionMeta={`${filledCount}/${doc.items.length}`}
        baseInfo={(compact) => (
          <BaseInfoCard
            title={h.partName}
            subtitle={`${h.partNo} · ${doc.formNo}`}
            facts={baseFacts}
            compact={compact}
            onEdit={() => setBaseEdit(true)}
          />
        )}
        list={
          <InspectGroupList
            items={doc.items}
            getKey={(it) => it.seq}
            isDone={(it) => machItemFilled(it)}
            renderItem={(it, i) => {
              const status = machStatus(it);
              const actual =
                formatReadingSummary(it.actualReadings, "加工实测") || "待实测";
              const recheck =
                formatReadingSummary(it.recheckReadings, "复测") || "待复测";
              const rough = it.roughness.trim()
                ? `粗糙度 ${it.roughness.trim()}`
                : "";
              return (
                <InspectItemCard
                  dense
                  title={`${String(it.seq).padStart(2, "0")} ${it.content}`}
                  requirement={it.requirement}
                  summaryLines={[
                    [actual, rough].filter(Boolean).join("　"),
                    recheck,
                  ]}
                  status={status}
                  labels={{ ok: "正常", out: "超差", pending: "待完成" }}
                  onFill={() => setSheetIdx(i)}
                />
              );
            }}
          />
        }
      >
        <section className="form-block">
          <div className="section-head">完工判定</div>
          <JudgmentChips
            value={doc.inspectorJudgment}
            onChange={(inspectorJudgment) => setDoc({ ...doc, inspectorJudgment })}
            optionLabels={{ ok: "检验合格", out: "检验不合格" }}
          />
        </section>
      </DetailFormShell>

      <SaveBar
        onSave={save}
        label="保存机加记录"
        disabled={!allDone}
        progress={`${filledCount}/${doc.items.length}`}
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
                <DateField
                  value={h.processDate}
                  onChange={(processDate) => setDoc({ ...doc, header: { ...h, processDate } })}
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
          <div className="sheet-groups">
            <section className="sheet-group">
              <div className="sheet-group-title">图纸技术要求</div>
              <div className="sheet-group-body is-process">{sheetItem.requirement || "—"}</div>
            </section>
            <section className="sheet-group sheet-group-line">
              <div className="sheet-group-title">加工实测</div>
              <div className="sheet-group-body">
                {colorJudgmentText(
                  [
                    sheetItem.actualReadings.map((v) => v.trim()).filter(Boolean).join(" / ") || "—",
                    sheetItem.actualReadings.some((v) => readingOutOfSpec(sheetItem.requirement, v))
                      ? "超差"
                      : sheetItem.actualReadings.some((v) => v.trim())
                        ? "正常"
                        : "",
                  ]
                    .filter(Boolean)
                    .join(" · "),
                )}
              </div>
            </section>
            <section className="sheet-group">
              <div className="sheet-group-title">复测</div>
              <ReadingGrid
                labelPrefix="复测"
                readings={sheetItem.recheckReadings}
                requirement={sheetItem.requirement}
                onChange={(idx, value) => {
                  const items = [...doc.items];
                  const recheckReadings = [...items[sheetIdx].recheckReadings];
                  recheckReadings[idx] = value;
                  items[sheetIdx] = { ...items[sheetIdx], recheckReadings };
                  setDoc({ ...doc, items });
                }}
              />
            </section>
            <section className="sheet-group">
              <div className="sheet-group-title">粗糙度</div>
              <div className="field">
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
            </section>
          </div>
        ) : null}
      </ItemSheet>
    </>
  );
}
