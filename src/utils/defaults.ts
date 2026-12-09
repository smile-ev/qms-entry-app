import type { FlowDoc, FlowProblem, MachDoc, StructDoc } from "../types";
import { normalizeDateTime, nowLocalInput, todayDate } from "./datetime";
import { emptyReadings, readingSlotCount, resizeReadings } from "./readings";
import { defaultReadingFromRequirement } from "./spec";

/** 新建单据时的表头初值（静默写入） */
export const DEFAULTS = {
  orderNo: "ZJ25037",
  techStatus: "D",
  wireGrade: "HS-90",
  team: "主机班组",
  operator: "邹锦伟",
  inspector: "李明",
  qcStamp: "检02",
  judgment: "合格" as const,
  qty: 1,
  inspectQty: 1,
  submitQty: 1,
} as const;

export function emptyProblem(): FlowProblem {
  return {
    stepName: "",
    note: "",
    recorder: DEFAULTS.inspector,
    foundTime: nowLocalInput(),
    recheck: "",
  };
}

/** 兼容旧版 string[] 问题记录；允许空数组（删除后不强制补回） */
export function normalizeProblemNotes(raw: unknown): FlowProblem[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 0) return [];
  return raw.map((item) => {
    if (typeof item === "string") {
      return {
        stepName: "",
        note: item,
        recorder: DEFAULTS.inspector,
        foundTime: "",
        recheck: "" as const,
      };
    }
    const o = item as Partial<FlowProblem>;
    return {
      stepName: o.stepName || "",
      note: o.note || "",
      recorder: o.recorder?.trim() ? o.recorder : DEFAULTS.inspector,
      foundTime: o.foundTime || "",
      recheck: (o.recheck || "") as FlowProblem["recheck"],
    };
  });
}

function fillIfEmpty(current: string, fallback: string) {
  return current?.trim() ? current : fallback;
}

export function applyFlowHeaderDefaults(doc: FlowDoc): FlowDoc {
  const h = doc.header;
  const now = nowLocalInput();
  return {
    ...doc,
    header: {
      ...h,
      orderNo: fillIfEmpty(h.orderNo, DEFAULTS.orderNo),
      qty: h.qty || DEFAULTS.qty,
      prodDate: fillIfEmpty(h.prodDate, todayDate()),
      wireGrade: fillIfEmpty(h.wireGrade, DEFAULTS.wireGrade),
      techStatus: fillIfEmpty(h.techStatus, DEFAULTS.techStatus),
      stampNo: fillIfEmpty(h.stampNo, h.partNo.slice(-6) || ""),
      // 完工判定由检验员填写，不静默预填合格
      completion: (h.completion || "") as FlowDoc["header"]["completion"],
      problemNotes: normalizeProblemNotes(h.problemNotes),
    },
    steps: doc.steps.map((s) => ({
      ...s,
      selfUser: fillIfEmpty(s.selfUser, DEFAULTS.operator),
      qcUser: fillIfEmpty(s.qcUser, DEFAULTS.inspector),
      qcStamp: fillIfEmpty(s.qcStamp, DEFAULTS.qcStamp),
      selfConclusion: (s.selfConclusion || DEFAULTS.judgment) as typeof s.selfConclusion,
      // 专检结论默认预填合格；未点完成前不计入已填状态
      qcConclusion: (s.qcConclusion || DEFAULTS.judgment) as typeof s.qcConclusion,
      selfTime: normalizeDateTime(fillIfEmpty(s.selfTime, now)),
      qcTime: normalizeDateTime(fillIfEmpty(s.qcTime, now)),
      qcDone: !!s.qcDone,
    })),
  };
}

export function applyStructDefaults(doc: StructDoc): StructDoc {
  const h = doc.header;
  return {
    ...doc,
    header: {
      ...h,
      orderNo: fillIfEmpty(h.orderNo, DEFAULTS.orderNo),
      team: fillIfEmpty(h.team, DEFAULTS.team),
      traceNo: fillIfEmpty(h.traceNo, h.partNo.slice(-8) || ""),
      submitQty: h.submitQty || DEFAULTS.submitQty,
      inspectQty: h.inspectQty || DEFAULTS.inspectQty,
    },
    items: doc.items.map((it) => ({
      ...it,
      readings: resizeReadings(
        it.readings,
        readingSlotCount(it.requirement, it.project),
      ),
    })),
    inspector: fillIfEmpty(doc.inspector, DEFAULTS.inspector),
    inspectDate: fillIfEmpty(doc.inspectDate, todayDate()),
    // 判定留给检验员填写
    judgment: (doc.judgment || "") as StructDoc["judgment"],
  };
}

export function applyMachDefaults(doc: MachDoc): MachDoc {
  const h = doc.header;
  const now = nowLocalInput();
  return {
    ...doc,
    header: {
      ...h,
      orderNo: fillIfEmpty(h.orderNo, DEFAULTS.orderNo),
      processDate: fillIfEmpty(h.processDate, todayDate()),
      traceNo: fillIfEmpty(h.traceNo, h.partNo.slice(-8) || ""),
    },
    items: doc.items.map((it) => {
      const slots = 1;
      const def = defaultReadingFromRequirement(it.requirement);
      const actual = resizeReadings(it.actualReadings, slots).map((v) =>
        v.trim() ? v : def,
      );
      return {
        ...it,
        actualReadings: actual.some((v) => v.trim()) ? actual : def ? [def] : emptyReadings(slots),
        recheckReadings: resizeReadings(it.recheckReadings, slots),
      };
    }),
    operator: fillIfEmpty(doc.operator, DEFAULTS.operator),
    inspector: fillIfEmpty(doc.inspector, DEFAULTS.inspector),
    operatorTime: normalizeDateTime(fillIfEmpty(doc.operatorTime, now)),
    inspectorTime: normalizeDateTime(fillIfEmpty(doc.inspectorTime, now)),
    appearance: (doc.appearance || DEFAULTS.judgment) as MachDoc["appearance"],
    operatorJudgment: (doc.operatorJudgment || DEFAULTS.judgment) as MachDoc["operatorJudgment"],
    // 检验结论留给检验员填写
    inspectorJudgment: (doc.inspectorJudgment || "") as MachDoc["inspectorJudgment"],
  };
}

export function finalizeFlowForSave(doc: FlowDoc): FlowDoc {
  return applyFlowHeaderDefaults(doc);
}

export function finalizeStructForSave(doc: StructDoc): StructDoc {
  return applyStructDefaults(doc);
}

export function finalizeMachForSave(doc: MachDoc): MachDoc {
  return applyMachDefaults(doc);
}
