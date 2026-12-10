import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BaseInfoCard } from "../../components/BaseInfoCard";
import { DateField } from "../../components/DateField";
import { DetailFormShell } from "../../components/DetailFormShell";
import { FlowBottomBar } from "../../components/FlowBottomBar";
import { TapField } from "../../components/FieldInputDialog";
import { InspectGroupList } from "../../components/InspectGroupList";
import { InspectItemCard, colorJudgmentText } from "../../components/InspectItemCard";
import { ItemSheet } from "../../components/ItemSheet";
import { JudgmentChips } from "../../components/JudgmentChips";
import { toast } from "../../components/Toast";
import { useStore } from "../../context/StoreContext";
import type { FlowDoc, FlowProblem, FlowStep } from "../../types";
import {
  applyFlowHeaderDefaults,
  DEFAULTS,
  emptyProblem,
  finalizeFlowForSave,
} from "../../utils/defaults";
import { nowLocalInput } from "../../utils/datetime";
import { flowStepFilled } from "../../utils/progress";

function stepStatus(s: FlowStep): "pending" | "ok" | "out" {
  if (!s.qcDone) return "pending";
  if (s.qcConclusion === "不合格") return "out";
  if (s.qcConclusion === "合格") return "ok";
  return "pending";
}

function stepSummary(s: FlowStep): string {
  const parts: string[] = [];
  if (s.selfUser || s.selfConclusion) {
    parts.push(`自检 ${s.selfUser || ""} ${s.selfConclusion || ""}`.trim());
  }
  if (s.qcDone && (s.qcStamp || s.qcConclusion)) {
    parts.push(`专检 ${s.qcStamp || ""} ${s.qcConclusion || ""}`.trim());
  } else {
    parts.push("待专检");
  }
  return parts.join("　");
}

function problemFilled(p: FlowProblem) {
  return !!(p.note.trim() || p.stepName.trim() || p.recheck);
}

function stepProblemKey(s: FlowStep) {
  return s.name || s.no;
}

function findStepProblemIdx(notes: FlowProblem[], step: FlowStep) {
  const key = stepProblemKey(step);
  const emptyIdx = notes.findIndex((p) => p.stepName === key && !p.note.trim());
  if (emptyIdx >= 0) return emptyIdx;
  return notes.findIndex((p) => p.stepName === key);
}

export function MobileFlowDoc() {
  const { id } = useParams();
  const nav = useNavigate();
  const { getFlow, updateFlow, ready } = useStore();
  const src = id ? getFlow(id) : undefined;
  const [doc, setDoc] = useState<FlowDoc | null>(null);
  const [sheetIdx, setSheetIdx] = useState<number | null>(null);
  const [problemIdx, setProblemIdx] = useState<number | null>(null);
  const [baseEdit, setBaseEdit] = useState(false);
  const [problemsSheet, setProblemsSheet] = useState(false);

  useEffect(() => {
    if (src) setDoc(applyFlowHeaderDefaults(structuredClone(src)));
  }, [src?.id, src?.updatedAt]);

  const sheetStep = sheetIdx != null ? doc?.steps[sheetIdx] : undefined;
  const sheetProblem = problemIdx != null ? doc?.header.problemNotes[problemIdx] : undefined;
  const sheetStepProblemIdx =
    sheetStep && doc ? findStepProblemIdx(doc.header.problemNotes, sheetStep) : -1;
  const sheetStepProblem =
    sheetStepProblemIdx >= 0 ? doc?.header.problemNotes[sheetStepProblemIdx] : undefined;
  const filledCount = useMemo(
    () => doc?.steps.filter(flowStepFilled).length ?? 0,
    [doc],
  );
  const problemCount = useMemo(
    () => doc?.header.problemNotes.filter(problemFilled).length ?? 0,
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

  const setStepQcConclusion = (idx: number, qcConclusion: FlowStep["qcConclusion"]) => {
    setDoc((d) => {
      if (!d) return d;
      const step = d.steps[idx];
      const steps = [...d.steps];
      steps[idx] = { ...step, qcConclusion };
      const key = stepProblemKey(step);
      let problemNotes = [...d.header.problemNotes];

      if (qcConclusion === "不合格") {
        const pIdx = findStepProblemIdx(problemNotes, step);
        if (pIdx < 0) {
          problemNotes = [
            ...problemNotes,
            {
              ...emptyProblem(),
              stepName: key,
              recorder: DEFAULTS.inspector,
              foundTime: nowLocalInput(),
            },
          ];
        } else if (!problemNotes[pIdx].stepName) {
          problemNotes[pIdx] = { ...problemNotes[pIdx], stepName: key };
        }
      } else {
        problemNotes = problemNotes.filter(
          (p) => !(p.stepName === key && !p.note.trim() && !p.recheck),
        );
      }

      return { ...d, steps, header: { ...d.header, problemNotes } };
    });
  };

  const persistFlow = (next: FlowDoc) => {
    setDoc(next);
    updateFlow(next);
  };

  const confirmStep = (idx: number): boolean => {
    const step = doc.steps[idx];
    const qcConclusion = step.qcConclusion || "合格";
    if (qcConclusion === "不合格") {
      const pIdx = findStepProblemIdx(doc.header.problemNotes, step);
      const note = pIdx >= 0 ? doc.header.problemNotes[pIdx].note.trim() : "";
      if (!note) {
        toast("不合格工序需填写问题记录");
        return false;
      }
    }
    const steps = [...doc.steps];
    steps[idx] = {
      ...step,
      qcDone: true,
      qcConclusion,
      qcStamp: step.qcStamp || DEFAULTS.qcStamp,
      qcTime: step.qcTime || nowLocalInput(),
      qcUser: step.qcUser || DEFAULTS.inspector,
    };
    persistFlow({ ...doc, steps });
    return true;
  };

  const patchProblem = (idx: number, patch: Partial<FlowProblem>) => {
    const problemNotes = [...doc.header.problemNotes];
    problemNotes[idx] = { ...problemNotes[idx], ...patch };
    setDoc({ ...doc, header: { ...doc.header, problemNotes } });
  };

  const removeProblem = (idx: number) => {
    setDoc((d) => {
      if (!d) return d;
      return {
        ...d,
        header: {
          ...d.header,
          problemNotes: d.header.problemNotes.filter((_, j) => j !== idx),
        },
      };
    });
    setProblemIdx((cur) => {
      if (cur == null) return null;
      if (cur === idx) return null;
      if (cur > idx) return cur - 1;
      return cur;
    });
    toast("已删除");
  };

  const allDone = filledCount >= doc.steps.length && doc.steps.length > 0;
  const judgeAndSave = (completion: "合格" | "不合格") => {
    if (!allDone) {
      toast(`还有 ${doc.steps.length - filledCount} 项未完成，不能保存`);
      return;
    }
    const next = {
      ...doc,
      header: { ...doc.header, completion },
    };
    setDoc(next);
    updateFlow(finalizeFlowForSave(next));
    toast(completion === "合格" ? "已判定合格并保存" : "已判定不合格并保存");
    nav("/m");
  };

  const h = doc.header;
  const baseFacts = [
    { label: "订单", value: h.orderNo },
    { label: "日期", value: h.prodDate },
    { label: "数量", value: String(h.qty) },
    { label: "状态", value: h.techStatus },
    { label: "焊丝牌号", value: h.wireGrade },
    { label: "钢印号", value: h.stampNo },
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
        sectionTitle="工序检验"
        sectionMeta={`${filledCount}/${doc.steps.length}`}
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
            items={doc.steps}
            getKey={(s, i) => `${s.no}-${i}`}
            isDone={(s) => flowStepFilled(s)}
            renderItem={(s, i) => (
              <InspectItemCard
                dense
                title={`${String(s.no).padStart(2, "0")} ${s.name} · ${s.unit}`}
                requirement={s.content}
                summary={stepSummary(s)}
                status={stepStatus(s)}
                labels={{ ok: "合格", out: "不合格", pending: "待完成" }}
                onFill={() => setSheetIdx(i)}
              />
            )}
          />
        }
      />

      <FlowBottomBar
        problemCount={problemCount}
        judgment={h.completion === "合格" || h.completion === "不合格" ? h.completion : ""}
        disabled={!allDone}
        progress={`${filledCount}/${doc.steps.length}`}
        onProblems={() => setProblemsSheet(true)}
        onJudge={judgeAndSave}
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
                <TapField
                  label="订单号"
                  value={h.orderNo}
                  onChange={(orderNo) => setDoc({ ...doc, header: { ...h, orderNo } })}
                />
              </div>
              <div className="field">
                <label>生产日期</label>
                <DateField
                  value={h.prodDate}
                  onChange={(prodDate) => setDoc({ ...doc, header: { ...h, prodDate } })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>数量</label>
                <TapField
                  label="数量"
                  value={String(h.qty)}
                  inputMode="numeric"
                  onChange={(v) =>
                    setDoc({ ...doc, header: { ...h, qty: Number(v) || 1 } })
                  }
                />
              </div>
              <div className="field">
                <label>技术状态</label>
                <TapField
                  label="技术状态"
                  value={h.techStatus}
                  onChange={(techStatus) => setDoc({ ...doc, header: { ...h, techStatus } })}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>焊丝牌号</label>
                <TapField
                  label="焊丝牌号"
                  value={h.wireGrade}
                  onChange={(wireGrade) => setDoc({ ...doc, header: { ...h, wireGrade } })}
                />
              </div>
              <div className="field">
                <label>钢印号</label>
                <TapField
                  label="钢印号"
                  value={h.stampNo}
                  onChange={(stampNo) => setDoc({ ...doc, header: { ...h, stampNo } })}
                />
              </div>
            </div>
            <div className="form-row">
              <label className="toggle-line">
                <span>首件</span>
                <input
                  type="checkbox"
                  checked={h.isFirst}
                  onChange={(e) =>
                    setDoc({ ...doc, header: { ...h, isFirst: e.target.checked } })
                  }
                />
              </label>
              <label className="toggle-line">
                <span>关重件</span>
                <input
                  type="checkbox"
                  checked={h.isCritical}
                  onChange={(e) =>
                    setDoc({ ...doc, header: { ...h, isCritical: e.target.checked } })
                  }
                />
              </label>
            </div>
          </div>
        </div>
      </ItemSheet>

      <ItemSheet
        open={problemsSheet}
        from="bottom"
        stickyDone
        title="具体问题记录"
        statusLabel="完成"
        onClose={() => setProblemsSheet(false)}
        onDone={() => setProblemsSheet(false)}
      >
        <div className="inspect-list inspect-list-dense">
          {h.problemNotes.length === 0 ? (
            <div className="empty-block">暂无问题记录</div>
          ) : (
            h.problemNotes.map((p, i) => {
              const brief = (p.note || "").trim().replace(/\s+/g, " ");
              return (
                <InspectItemCard
                  key={`problem-${i}-${p.stepName}-${p.note.slice(0, 12)}`}
                  dense
                  index={i + 1}
                  title={p.stepName || "未关联工序"}
                  requirement=""
                  lead={brief || "点击填写问题内容"}
                  summary={`发现人 ${p.recorder || "--"}　发现时间 ${p.foundTime || "--"}`}
                  markLabel="复检结论"
                  markValue={p.recheck || "--"}
                  status={
                    p.recheck === "不合格" ? "out" : p.recheck === "合格" ? "ok" : "pending"
                  }
                  onFill={() => {
                    const patch: Partial<FlowProblem> = {};
                    if (!p.recorder?.trim()) patch.recorder = DEFAULTS.inspector;
                    if (!p.foundTime?.trim()) patch.foundTime = nowLocalInput();
                    if (Object.keys(patch).length) patchProblem(i, patch);
                    setProblemsSheet(false);
                    setProblemIdx(i);
                  }}
                  onDelete={() => removeProblem(i)}
                />
              );
            })
          )}
        </div>
      </ItemSheet>

      <ItemSheet
        open={problemIdx != null && !!sheetProblem}
        title="填写问题记录"
        from="bottom"
        stickyDone
        statusLabel="完成"
        onClose={() => setProblemIdx(null)}
        onDone={() => setProblemIdx(null)}
      >
        {sheetProblem && problemIdx != null ? (
          <div className="stack form-stack qc-compact">
            <div className="field">
              <label>工序名称</label>
              <div className="readonly-value">{sheetProblem.stepName || "--"}</div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>问题发现人</label>
                <div className="readonly-value">{sheetProblem.recorder || "--"}</div>
              </div>
              <div className="field">
                <label>发现时间</label>
                <div className="readonly-value">{sheetProblem.foundTime || "--"}</div>
              </div>
            </div>
            <div className="field">
              <label>问题记录</label>
              <TapField
                label="问题记录"
                value={sheetProblem.note}
                placeholder="描述发现的问题…"
                multiline
                rows={4}
                onChange={(note) => patchProblem(problemIdx, { note })}
              />
            </div>
            <JudgmentChips
              value={sheetProblem.recheck}
              onChange={(recheck) => patchProblem(problemIdx, { recheck })}
              optionLabels={{ ok: "复检合格", out: "复检不合格" }}
            />
          </div>
        ) : null}
      </ItemSheet>

      <ItemSheet
        open={sheetIdx != null && !!sheetStep}
        title={sheetStep ? sheetStep.name : ""}
        statusLabel="完成"
        stickyDone
        itemIndex={sheetIdx ?? undefined}
        itemCount={doc.steps.length}
        onClose={() => setSheetIdx(null)}
        onDone={() => {
          if (sheetIdx != null && !confirmStep(sheetIdx)) return;
          setSheetIdx(null);
        }}
      >
        {sheetStep && sheetIdx != null ? (
          <div className="sheet-groups">
            <section className="sheet-group">
              <div className="sheet-group-title">工序内容</div>
              <div className="sheet-group-body is-process">{sheetStep.content || "—"}</div>
            </section>
            <section className="sheet-group sheet-group-line">
              <div className="sheet-group-title">自检</div>
              <div className="sheet-group-body">
                {colorJudgmentText(
                  [sheetStep.selfUser, sheetStep.selfConclusion, sheetStep.selfTime]
                    .filter(Boolean)
                    .join(" · ") || "—",
                )}
              </div>
            </section>
            <section className="sheet-group">
              <div className="sheet-group-title">专检</div>
              <JudgmentChips
                value={sheetStep.qcConclusion}
                onChange={(qcConclusion) => setStepQcConclusion(sheetIdx, qcConclusion)}
                optionLabels={{ ok: "专检合格", out: "专检不合格" }}
              />
              {sheetStep.qcConclusion === "不合格" && sheetStepProblemIdx >= 0 ? (
                <div className="field" style={{ marginTop: 12 }}>
                  <label>问题描述</label>
                  <TapField
                    label="问题描述"
                    value={sheetStepProblem?.note ?? ""}
                    placeholder={`描述「${sheetStep.name}」发现的问题…`}
                    multiline
                    rows={4}
                    onChange={(note) => patchProblem(sheetStepProblemIdx, { note })}
                  />
                </div>
              ) : null}
            </section>
          </div>
        ) : null}
      </ItemSheet>
    </>
  );
}
