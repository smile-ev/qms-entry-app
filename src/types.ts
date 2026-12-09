export type Judgment = "" | "合格" | "不合格";

export interface FlowStep {
  no: string;
  name: string;
  content: string;
  unit: string;
  selfUser: string;
  selfConclusion: Judgment;
  selfTime: string;
  qcUser: string;
  qcStamp: string;
  qcConclusion: Judgment;
  qcTime: string;
  /** 检验员点过「完成」后才算已填写，用于状态展示 */
  qcDone?: boolean;
}

/** 具体问题记录表一行 */
export interface FlowProblem {
  stepName: string;
  note: string;
  /** 问题发现人 */
  recorder: string;
  /** 发现时间 */
  foundTime: string;
  recheck: Judgment;
}

export interface FlowHeader {
  orderNo: string;
  qty: number;
  prodDate: string;
  partName: string;
  partNo: string;
  isFirst: boolean;
  isCritical: boolean;
  wireGrade: string;
  stampNo: string;
  techStatus: string;
  completion: Judgment;
  problemNotes: FlowProblem[];
}

export interface FlowDoc {
  id: string;
  type: "flow";
  formNo: string;
  header: FlowHeader;
  steps: FlowStep[];
  remarks?: string;
  signatureData?: string;
  updatedAt: string;
}

export interface StructItem {
  seq: number;
  project: string;
  requirement: string;
  readings: string[];
}

export interface StructHeader {
  orderNo: string;
  partName: string;
  partNo: string;
  traceNo: string;
  team: string;
  submitQty: number;
  isFirst: boolean;
  isCritical: boolean;
  inspectQty: number;
}

export interface StructDoc {
  id: string;
  type: "struct";
  formNo: string;
  header: StructHeader;
  items: StructItem[];
  judgment: Judgment;
  inspector: string;
  inspectDate: string;
  remarks?: string;
  signatureData?: string;
  updatedAt: string;
}

export interface MachItem {
  seq: number;
  content: string;
  requirement: string;
  roughness: string;
  actualReadings: string[];
  recheckReadings: string[];
}

export interface MachHeader {
  partName: string;
  partNo: string;
  orderNo: string;
  processDate: string;
  traceNo: string;
  isFirst: boolean;
  isCritical: boolean;
}

export interface MachDoc {
  id: string;
  type: "mach";
  formNo: string;
  header: MachHeader;
  items: MachItem[];
  appearance: Judgment;
  operatorJudgment: Judgment;
  inspectorJudgment: Judgment;
  operator: string;
  inspector: string;
  operatorTime: string;
  inspectorTime: string;
  remarks?: string;
  signatureData?: string;
  updatedAt: string;
}

export type AnyDoc = FlowDoc | StructDoc | MachDoc;

export interface EntryStore {
  flows: FlowDoc[];
  structs: StructDoc[];
  machs: MachDoc[];
}

export interface FlowCatalogStep {
  no: string;
  name: string;
  content: string;
  unit: string;
}

export interface FlowCatalog {
  id: string;
  type: "flow";
  formNo: string;
  partName: string;
  partNo: string;
  steps: FlowCatalogStep[];
}

export interface StructCatalogItem {
  seq: number;
  project: string;
  requirement: string;
}

export interface StructCatalog {
  id: string;
  type: "struct";
  formNo: string;
  partName: string;
  partNo: string;
  items: StructCatalogItem[];
}

export interface MachCatalogItem {
  seq: number;
  content: string;
  requirement: string;
  roughness: string;
}

export interface MachCatalog {
  id: string;
  type: "mach";
  formNo: string;
  partName: string;
  partNo: string;
  items: MachCatalogItem[];
}