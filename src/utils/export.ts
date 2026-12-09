import * as XLSX from "xlsx";
import type { FlowDoc, MachDoc, StructDoc } from "../types";
import { docCompletionPercent } from "./progress";
import { downloadChinesePdf } from "./pdfChinese";
import { flowPrintHtml, machPrintHtml, structPrintHtml } from "./print";

export function exportFlowsExcel(flows: FlowDoc[]) {
  const rows = flows.flatMap((f) =>
    f.steps.map((s) => ({
      单据ID: f.id,
      表号: f.formNo,
      订单号: f.header.orderNo,
      零件名称: f.header.partName,
      图号: f.header.partNo,
      数量: f.header.qty,
      钢印号: f.header.stampNo,
      关重件: f.header.isCritical ? "是" : "否",
      首件: f.header.isFirst ? "是" : "否",
      完成度: `${docCompletionPercent(f)}%`,
      工序号: s.no,
      工序名称: s.name,
      工序内容: s.content,
      单位: s.unit,
      自检人: s.selfUser,
      自检结论: s.selfConclusion,
      自检时间: s.selfTime,
      专检人: s.qcUser,
      检号: s.qcStamp,
      专检结论: s.qcConclusion,
      专检时间: s.qcTime,
      完工判定: f.header.completion,
    })),
  );
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "工序流程卡");
  XLSX.writeFile(wb, `工序流程卡_${Date.now()}.xlsx`);
}

export function exportStructsExcel(structs: StructDoc[]) {
  const rows = structs.flatMap((d) =>
    d.items.map((it) => ({
      单据ID: d.id,
      表号: d.formNo,
      订单号: d.header.orderNo,
      零件名称: d.header.partName,
      图号: d.header.partNo,
      追溯号: d.header.traceNo,
      班组: d.header.team,
      交检数: d.header.submitQty,
      检验数: d.header.inspectQty,
      完成度: `${docCompletionPercent(d)}%`,
      序号: it.seq,
      项目: it.project,
      技术要求: it.requirement,
      测量1: it.readings[0] || "",
      测量2: it.readings[1] || "",
      测量3: it.readings[2] || "",
      测量4: it.readings[3] || "",
      测量5: it.readings[4] || "",
      判定: d.judgment,
      检验员: d.inspector,
      检验日期: d.inspectDate,
    })),
  );
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "结构件检验记录");
  XLSX.writeFile(wb, `结构件检验记录_${Date.now()}.xlsx`);
}

export function exportMachsExcel(machs: MachDoc[]) {
  const rows = machs.flatMap((d) =>
    d.items.map((it) => ({
      单据ID: d.id,
      表号: d.formNo,
      订单号: d.header.orderNo,
      零件名称: d.header.partName,
      图号: d.header.partNo,
      追溯号: d.header.traceNo,
      完成度: `${docCompletionPercent(d)}%`,
      序号: it.seq,
      检测内容: it.content,
      图纸要求: it.requirement,
      粗糙度: it.roughness,
      实测值: it.actualReadings.filter(Boolean).join("/"),
      复验值: it.recheckReadings.filter(Boolean).join("/"),
      加工者判定: d.operatorJudgment,
      检验员判定: d.inspectorJudgment,
      加工者: d.operator,
      检验员: d.inspector,
    })),
  );
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "机加检测记录");
  XLSX.writeFile(wb, `机加检测记录_${Date.now()}.xlsx`);
}

export async function exportFlowPdf(flow: FlowDoc) {
  await downloadChinesePdf(
    `工序流程卡_${flow.header.partNo}_${Date.now()}.pdf`,
    flowPrintHtml(flow),
    false,
  );
}

export async function exportStructPdf(rec: StructDoc) {
  await downloadChinesePdf(
    `结构件检验记录_${rec.header.partNo}_${Date.now()}.pdf`,
    structPrintHtml(rec),
    false,
  );
}

export async function exportMachPdf(rec: MachDoc) {
  await downloadChinesePdf(
    `机加检测记录_${rec.header.partNo}_${Date.now()}.pdf`,
    machPrintHtml(rec),
    true, // 宽表横排，贴近附件机加记录
  );
}

export function exportStatsExcel(flows: FlowDoc[], structs: StructDoc[], machs: MachDoc[]) {
  const avg = (docs: { id: string }[]) => {
    if (!docs.length) return 0;
    const sum = docs.reduce((a, d) => a + docCompletionPercent(d as FlowDoc), 0);
    return Math.round(sum / docs.length);
  };
  const summary = [
    { 类型: "工序流程卡", 总数: flows.length, 平均完成度: `${avg(flows)}%` },
    { 类型: "结构件检验", 总数: structs.length, 平均完成度: `${avg(structs)}%` },
    { 类型: "机加检测", 总数: machs.length, 平均完成度: `${avg(machs)}%` },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "汇总");
  XLSX.writeFile(wb, `质量统计_${Date.now()}.xlsx`);
}