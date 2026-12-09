import type {
  AnyDoc,
  FlowDoc,
  FlowHeader,
  FlowStep,
  MachDoc,
  MachItem,
  StructDoc,
  StructItem,
} from "../types";
import { readingsFilled } from "./readings";

/** 单据结论态：待完成 / 合格 / 不合格 */
export type DocMarkStatus = "pending" | "ok" | "out";

export const DOC_MARK_LABEL: Record<DocMarkStatus, string> = {
  pending: "待完成",
  ok: "合格",
  out: "不合格",
};

function nonEmpty(s: string | number | undefined): boolean {
  if (typeof s === "number") return s > 0;
  return (s ?? "").toString().trim() !== "";
}

export function flowHeaderFilled(h: FlowHeader): boolean {
  return (
    nonEmpty(h.orderNo) &&
    h.qty > 0 &&
    nonEmpty(h.prodDate) &&
    nonEmpty(h.partName) &&
    nonEmpty(h.partNo)
  );
}

/** 以检验员点「完成」确认为进度（可预填结论，未确认仍待完成） */
export function flowStepFilled(s: FlowStep): boolean {
  return (
    !!s.qcDone &&
    nonEmpty(s.qcUser) &&
    nonEmpty(s.qcConclusion) &&
    nonEmpty(s.qcTime)
  );
}

export function flowCheckProgress(doc: FlowDoc): { filled: number; total: number } {
  const total = doc.steps.length;
  const filled = doc.steps.filter(flowStepFilled).length;
  return { filled, total };
}

export function structItemFilled(it: StructItem): boolean {
  return readingsFilled(it.readings);
}

export function structCheckProgress(doc: StructDoc): { filled: number; total: number } {
  const total = doc.items.length;
  const filled = doc.items.filter(structItemFilled).length;
  return { filled, total };
}

/** 以检验员复测是否完成为进度（加工者实测默认折叠） */
export function machItemFilled(it: MachItem): boolean {
  return readingsFilled(it.recheckReadings);
}

export function machCheckProgress(doc: MachDoc): { filled: number; total: number } {
  const total = doc.items.length;
  const filled = doc.items.filter(machItemFilled).length;
  return { filled, total };
}

/** 工单状态只跟整单判定：合格 / 不合格 / 未判定→待完成 */
function markFromJudgment(v: string | undefined): DocMarkStatus {
  if (v === "合格") return "ok";
  if (v === "不合格") return "out";
  return "pending";
}

export function flowDocMark(doc: FlowDoc): DocMarkStatus {
  return markFromJudgment(doc.header.completion);
}

export function structDocMark(doc: StructDoc): DocMarkStatus {
  return markFromJudgment(doc.judgment);
}

export function machDocMark(doc: MachDoc): DocMarkStatus {
  return markFromJudgment(doc.inspectorJudgment);
}

export function docMark(doc: AnyDoc): DocMarkStatus {
  if (doc.type === "flow") return flowDocMark(doc);
  if (doc.type === "struct") return structDocMark(doc);
  return machDocMark(doc);
}

export function docCompletionPercent(doc: FlowDoc | StructDoc | MachDoc): number {
  if (doc.type === "flow") {
    const headerOk = flowHeaderFilled(doc.header) ? 1 : 0;
    const { filled, total } = flowCheckProgress(doc);
    const denom = 1 + total;
    return Math.round(((headerOk + filled) / denom) * 100);
  }
  if (doc.type === "struct") {
    const headerOk =
      nonEmpty(doc.header.orderNo) &&
      nonEmpty(doc.header.partNo) &&
      doc.header.inspectQty >= 1
        ? 1
        : 0;
    const footerOk =
      nonEmpty(doc.judgment) && nonEmpty(doc.inspector) && nonEmpty(doc.inspectDate) ? 1 : 0;
    const { filled, total } = structCheckProgress(doc);
    const denom = 2 + total;
    return Math.round(((headerOk + footerOk + filled) / denom) * 100);
  }
  const headerOk = nonEmpty(doc.header.orderNo) && nonEmpty(doc.header.partNo) ? 1 : 0;
  const footerOk =
    nonEmpty(doc.inspectorJudgment) && nonEmpty(doc.inspector) && nonEmpty(doc.inspectorTime) ? 1 : 0;
  const { filled, total } = machCheckProgress(doc);
  const denom = 2 + total;
  return Math.round(((headerOk + footerOk + filled) / denom) * 100);
}