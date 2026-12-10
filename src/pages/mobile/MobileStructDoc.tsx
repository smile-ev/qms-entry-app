import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BaseInfoCard } from "../../components/BaseInfoCard";
import { DateField } from "../../components/DateField";
import { DetailFormShell } from "../../components/DetailFormShell";
import { InspectGroupList } from "../../components/InspectGroupList";
import { InspectItemCard } from "../../components/InspectItemCard";
import { ItemSheet } from "../../components/ItemSheet";
import { JudgmentChips } from "../../components/JudgmentChips";
import { ReadingGrid } from "../../components/ReadingGrid";
import { SaveBar } from "../../components/SaveBar";
import { toast } from "../../components/Toast";
import { useStore } from "../../context/StoreContext";
import type { StructDoc } from "../../types";
import { applyStructDefaults, finalizeStructForSave } from "../../utils/defaults";
import { structItemFilled } from "../../utils/progress";
import { formatReadingSummary, readingsSpecStatus } from "../../utils/spec";

function itemStatus(requirement: string, readings: string[]) {
  const st = readingsSpecStatus(requirement, readings);
  return st === "empty" ? ("pending" as const) : st;
}

export function MobileStructDoc() {
  const { id } = useParams();
  const nav = useNavigate();
  const { getStruct, updateStruct, ready } = useStore();
  const src = id ? getStruct(id) : undefined;
  const [doc, setDoc] = useState<StructDoc | null>(null);
  const [sheetIdx, setSheetIdx] = useState<number | null>(null);
  const [baseEdit, setBaseEdit] = useState(false);

  useEffect(() => {
    if (src) setDoc(applyStructDefaults(structuredClone(src)));
  }, [src?.id, src?.updatedAt]);

  const sheetItem = sheetIdx != null ? doc?.items[sheetIdx] : undefined;
  const filledCount = useMemo(
    () => doc?.items.filter(structItemFilled).length ?? 0,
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
    updateStruct(finalizeStructForSave(doc));
    toast("已保存");
    nav("/m");
  };

  const persistStruct = (next: StructDoc = doc) => {
    setDoc(next);
    updateStruct(next);
  };

  const h = doc.header;

  const baseFacts = [
    { label: "订单", value: h.orderNo },
    { label: "日期", value: doc.inspectDate },
    { label: "追溯", value: h.traceNo },
    { label: "班组", value: h.team },
    { label: "交检", value: String(h.submitQty) },
    { label: "检验", value: String(h.inspectQty) },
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
            isDone={(it) => structItemFilled(it)}
            renderItem={(it, i) => {
              const status = itemStatus(it.requirement, it.readings);
              return (
                <InspectItemCard
                  dense
                  title={`${String(it.seq).padStart(2, "0")} ${it.project}`}
                  requirement={it.requirement}
                  summary={
                    formatReadingSummary(it.readings) ||
                    (status === "pending" ? "待填写" : undefined)
                  }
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
            value={doc.judgment}
            onChange={(judgment) => setDoc({ ...doc, judgment })}
            optionLabels={{ ok: "检验合格", out: "检验不合格" }}
          />
        </section>
      </DetailFormShell>

      <SaveBar
        onSave={save}
        label="保存结构检验"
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
              <span className="k">零组件名称</span>
              <span className="v">{h.partName}</span>
            </div>
            <div className="kv">
              <span className="k">零组件号</span>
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
                <label>检验日期</label>
                <DateField
                  value={doc.inspectDate}
                  onChange={(inspectDate) => setDoc({ ...doc, inspectDate })}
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
                <label>班组</label>
                <input
                  value={h.team}
                  onChange={(e) => setDoc({ ...doc, header: { ...h, team: e.target.value } })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>交检数</label>
                <input
                  type="number"
                  min={1}
                  value={h.submitQty}
                  onChange={(e) =>
                    setDoc({ ...doc, header: { ...h, submitQty: Number(e.target.value) || 1 } })
                  }
                />
              </div>
              <div className="field">
                <label>检验数</label>
                <input
                  type="number"
                  min={1}
                  value={h.inspectQty}
                  onChange={(e) =>
                    setDoc({
                      ...doc,
                      header: { ...h, inspectQty: Math.max(1, Number(e.target.value) || 1) },
                    })
                  }
                />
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
        title={sheetItem ? sheetItem.project : ""}
        statusLabel="完成"
        stickyDone
        itemIndex={sheetIdx ?? undefined}
        itemCount={doc.items.length}
        onClose={() => setSheetIdx(null)}
        onDone={() => {
          persistStruct(doc);
          setSheetIdx(null);
        }}
      >
        {sheetItem && sheetIdx != null ? (
          <div className="sheet-groups">
            <section className="sheet-group">
              <div className="sheet-group-title">技术要求</div>
              <div className="sheet-group-body is-process">{sheetItem.requirement || "—"}</div>
            </section>
            <section className="sheet-group">
              <div className="sheet-group-title">实测</div>
              <ReadingGrid
                labelPrefix="实测"
                readings={sheetItem.readings}
                requirement={sheetItem.requirement}
                onChange={(idx, value) => {
                  const items = [...doc.items];
                  const readings = [...items[sheetIdx].readings];
                  readings[idx] = value;
                  items[sheetIdx] = { ...items[sheetIdx], readings };
                  setDoc({ ...doc, items });
                }}
              />
            </section>
          </div>
        ) : null}
      </ItemSheet>
    </>
  );
}
