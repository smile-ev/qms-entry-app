import catalogFlow from "../data/catalog-flow.json";
import catalogStruct from "../data/catalog-struct.json";
import catalogMach from "../data/catalog-mach.json";
import type {
  EntryStore,
  FlowCatalog,
  FlowDoc,
  FlowStep,
  MachCatalog,
  MachDoc,
  StructCatalog,
  StructDoc,
} from "../types";
import { DEFAULTS } from "../utils/defaults";
import { nowLocalInput, todayDate } from "../utils/datetime";
import { emptyReadings, readingSlotCount } from "../utils/readings";
import { defaultReadingFromRequirement } from "../utils/spec";
import { isActivePartDoc } from "../utils/visibility";

export const STORAGE_KEY = "ht-qms-entry-v9";

function blankFlowStep(s: FlowCatalog["steps"][0]): FlowStep {
  const now = nowLocalInput();
  return {
    no: s.no,
    name: s.name,
    content: s.content,
    unit: s.unit,
    // 加工者自检已完成；专检字段默认预填，点完成才算已填
    selfUser: DEFAULTS.operator,
    selfConclusion: "合格",
    selfTime: now,
    qcUser: DEFAULTS.inspector,
    qcStamp: DEFAULTS.qcStamp,
    qcConclusion: "合格",
    qcTime: now,
    qcDone: false,
  };
}

function flowFromCatalog(c: FlowCatalog): FlowDoc {
  return {
    id: c.id,
    type: "flow",
    formNo: c.formNo,
    header: {
      orderNo: DEFAULTS.orderNo,
      qty: DEFAULTS.qty,
      prodDate: todayDate(),
      partName: c.partName,
      partNo: c.partNo,
      isFirst: false,
      isCritical: false,
      wireGrade: DEFAULTS.wireGrade,
      stampNo: c.partNo.slice(-6),
      techStatus: DEFAULTS.techStatus,
      completion: "",
      problemNotes: [],
    },
    steps: c.steps.map(blankFlowStep),
    updatedAt: new Date().toISOString(),
  };
}

function structFromCatalog(c: StructCatalog): StructDoc {
  return {
    id: c.id,
    type: "struct",
    formNo: c.formNo,
    header: {
      orderNo: DEFAULTS.orderNo,
      partName: c.partName,
      partNo: c.partNo,
      traceNo: c.partNo.slice(-8),
      team: DEFAULTS.team,
      submitQty: DEFAULTS.submitQty,
      isFirst: false,
      isCritical: false,
      inspectQty: DEFAULTS.inspectQty,
    },
    items: c.items.map((it) => ({
      seq: it.seq,
      project: it.project,
      requirement: it.requirement,
      readings: emptyReadings(readingSlotCount(it.requirement, it.project)),
    })),
    judgment: "",
    inspector: DEFAULTS.inspector,
    inspectDate: todayDate(),
    updatedAt: new Date().toISOString(),
  };
}

function machFromCatalog(c: MachCatalog): MachDoc {
  return {
    id: c.id,
    type: "mach",
    formNo: c.formNo,
    header: {
      partName: c.partName,
      partNo: c.partNo,
      orderNo: DEFAULTS.orderNo,
      processDate: todayDate(),
      traceNo: c.partNo.slice(-8),
      isFirst: false,
      isCritical: true,
    },
    items: c.items.map((it) => {
      const def = defaultReadingFromRequirement(it.requirement);
      return {
        seq: it.seq,
        content: it.content,
        requirement: it.requirement,
        roughness: it.roughness,
        // 机加：加工者实测按技术要求预填；复测留给检验员
        actualReadings: def ? [def] : emptyReadings(1),
        recheckReadings: emptyReadings(1),
      };
    }),
    appearance: "合格",
    operatorJudgment: "合格",
    inspectorJudgment: "",
    operator: DEFAULTS.operator,
    inspector: DEFAULTS.inspector,
    operatorTime: nowLocalInput(),
    inspectorTime: nowLocalInput(),
    updatedAt: new Date().toISOString(),
  };
}

export function seedStore(): EntryStore {
  const flows = (catalogFlow as FlowCatalog[])
    .filter((c) => isActivePartDoc(c.partName))
    .map(flowFromCatalog);
  const structs = (catalogStruct as StructCatalog[])
    .filter((c) => isActivePartDoc(c.partName))
    .map(structFromCatalog);
  const machs = (catalogMach as MachCatalog[]).map(machFromCatalog);
  return { flows, structs, machs };
}

export function loadStore(): EntryStore {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seeded = seedStore();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    return JSON.parse(raw) as EntryStore;
  } catch {
    const seeded = seedStore();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

export function saveStore(store: EntryStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}