import type { FlowDoc, MachDoc, StructDoc } from "../types";
import { DEFAULTS } from "./defaults";
import { handDateHtml, handMarkHtml, handSignHtml } from "./handwrite";
import { readingOutOfSpec } from "./spec";
import { companyLogoHtml, flagStampHtml, qcStampHtml } from "./stamp";

function inkSignHtml(signatureData: string | undefined, fallbackName: string) {
  if (signatureData) {
    return `<img class="ink-sign" src="${signatureData}" alt="签名" />`;
  }
  return handSignHtml(fallbackName, "lg");
}

function readingCell(requirement: string, raw: string) {
  const v = esc(raw || "");
  if (!raw?.trim()) return "";
  const out = readingOutOfSpec(requirement, raw);
  return out ? `<span class="out-mark">${v}▲</span>` : v;
}

function readingsCells(requirement: string, readings: string[], cols: number) {
  return Array.from({ length: cols }, (_, i) => {
    return `<td class="c">${readingCell(requirement, readings[i] || "")}</td>`;
  }).join("");
}

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function yn(v: boolean) {
  return v ? "☑是　□否" : "□是　☑否";
}

function fmtDate(s: string) {
  if (!s) return "";
  return s.replace("T", " ").replaceAll("-", ".").trim();
}

function selfCell(user: string, time: string) {
  if (!user && !time) return "";
  return `<div class="sign-stack">${handSignHtml(user, "md")}${time ? handDateHtml(fmtDate(time)) : ""}</div>`;
}

function conclCell(conclusion: string) {
  if (!conclusion) return "";
  return `<div class="c">${handMarkHtml(conclusion)}</div>`;
}

function qcCell(stamp: string, user: string, conclusion: string, time: string) {
  if (conclusion !== "合格" && !user && !time) return "";
  const seal = qcStampHtml({ stampNo: stamp || DEFAULTS.qcStamp, conclusion: conclusion || "合格", size: "sm", rotate: -8 });
  return `<div class="qc-cell">${seal}<div class="qc-meta sign-stack">${handSignHtml(user, "sm")}${time ? handDateHtml(fmtDate(time)) : ""}</div></div>`;
}

export function flowPrintHtml(flow: FlowDoc) {
  const h = flow.header;
  const rows = flow.steps
    .map((s) => {
      const qcConcl = s.qcConclusion || (s.qcUser || s.qcStamp ? "合格" : "");
      return `<tr>
      <td class="c">${esc(s.no)}</td>
      <td class="c">${esc(s.name)}</td>
      <td class="content">${esc(s.content)}</td>
      <td class="c">${esc(s.unit)}</td>
      <td>${selfCell(s.selfUser, s.selfTime)}</td>
      <td class="c">${conclCell(s.selfConclusion)}</td>
      <td>${qcCell(s.qcStamp, s.qcUser, qcConcl, s.qcTime)}</td>
      <td class="c">${conclCell(s.qcConclusion || (qcConcl === "合格" ? "合格" : ""))}</td>
    </tr>`;
    })
    .join("");

  const notes = (h.problemNotes || []).filter(
    (n) => n.note?.trim() || n.stepName?.trim() || n.recheck,
  );
  const noteRows =
    notes.length > 0
      ? notes
          .map(
            (n, i) =>
              `<tr><td class="c">${i + 1}</td><td>${esc(n.stepName)}</td><td>${esc(n.note)}</td><td>${esc(n.recorder)}</td><td class="c">${esc(n.recheck || "")}</td></tr>`,
          )
          .join("")
      : [1, 2, 3]
          .map((i) => `<tr><td class="c">${i}</td><td></td><td></td><td></td><td></td></tr>`)
          .join("");

  const completionSeal =
    h.completion === "合格"
      ? qcStampHtml({ stampNo: DEFAULTS.qcStamp, conclusion: "合格", size: "md", rotate: -4 })
      : "";

  return `
<div class="paper-head">
  ${companyLogoHtml()}
  <div class="paper-title">中联恒通工序流程卡</div>
</div>
<div class="paper-sub">
  <span>产品技术状态：${esc(h.techStatus || "D")}</span>
  <span class="form-no">${esc(flow.formNo)}</span>
</div>
<table class="form-table head-table">
  <tr>
    <td class="lbl">订单号</td><td>${esc(h.orderNo)}</td>
    <td class="lbl">零件数量</td><td class="c">${h.qty || ""}</td>
    <td class="lbl">生产日期</td><td>${esc(fmtDate(h.prodDate))}</td>
  </tr>
  <tr>
    <td class="lbl">零件名称</td><td>${esc(h.partName)}</td>
    <td class="lbl">是否首件</td><td class="c">${yn(!!h.isFirst)}</td>
    <td class="lbl">是否关重件</td><td class="c">${yn(!!h.isCritical)}</td>
  </tr>
  <tr>
    <td class="lbl">零件图号</td><td>${esc(h.partNo)}</td>
    <td class="lbl">焊丝牌号</td><td>${esc(h.wireGrade)}</td>
    <td class="lbl">钢印号</td><td>${esc(h.stampNo)}</td>
  </tr>
</table>
<table class="form-table body-table">
  <thead>
    <tr>
      <th style="width:6%">工序号</th>
      <th style="width:9%">工序名称</th>
      <th style="width:38%">工序内容</th>
      <th style="width:8%">制作单位</th>
      <th style="width:11%">自检</th>
      <th style="width:7%">结论</th>
      <th style="width:14%">专检</th>
      <th style="width:7%">结论</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table>
<div class="note">注：自检一栏由操作者签名；专检一栏合格由检验员盖合格章。</div>
<table class="form-table">
  <tr>
    <td class="lbl" style="width:18%">完工判定</td>
    <td>${handMarkHtml(h.completion || "")} ${completionSeal}</td>
  </tr>
</table>
<div class="section-title">具　体　问　题　记　录　表</div>
<table class="form-table body-table">
  <thead>
    <tr>
      <th style="width:8%">序号</th>
      <th style="width:16%">工序名称</th>
      <th style="width:46%">问题记录</th>
      <th style="width:14%">记录人</th>
      <th style="width:16%">复检结论</th>
    </tr>
  </thead>
  <tbody>${noteRows}</tbody>
</table>
${flow.signatureData || flow.remarks ? `<div class="note" style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
  <span>${flow.remarks ? `备注：${esc(flow.remarks)}` : ""}</span>
  ${flow.signatureData ? `<span>签名：${inkSignHtml(flow.signatureData, "")}</span>` : ""}
</div>` : ""}`;
}

export function structPrintHtml(rec: StructDoc) {
  const h = rec.header;
  // 测量结果固定 5 列（与表头检验数无关，对齐附件）
  const cols = 5;
  const measureHead = Array.from({ length: cols }, (_, i) => `<th style="width:9%">${i + 1}</th>`).join("");
  const rows = rec.items
    .map((it) => {
      const cells = readingsCells(it.requirement, it.readings, cols);
      const out = it.readings.some((r) => readingOutOfSpec(it.requirement, r) === true);
      return `<tr class="${out ? "row-out" : ""}">
        <td class="c">${it.seq}</td>
        <td class="c">${esc(it.project)}${out ? `<div class="out-tag">超差</div>` : ""}</td>
        <td>${esc(it.requirement)}</td>
        ${cells}
      </tr>`;
    })
    .join("");

  const seal =
    rec.judgment === "合格"
      ? qcStampHtml({ stampNo: DEFAULTS.qcStamp, conclusion: "合格", size: "md", rotate: -5 })
      : "";

  return `
<div class="paper-head">
  ${companyLogoHtml()}
  <div class="paper-title-wrap">
    <div class="paper-co">中联恒通机械有限公司</div>
    <div class="paper-title">结构件检验记录</div>
  </div>
  <div class="form-no top-right">${esc(rec.formNo)}</div>
</div>
<table class="form-table head-table">
  <tr>
    <td class="lbl" style="width:16%">零（组）件号</td>
    <td style="width:34%">${esc(h.partNo)}</td>
    <td class="lbl" style="width:20%">零（组件）可追溯性编号</td>
    <td style="width:30%">${esc(h.traceNo)}</td>
  </tr>
  <tr>
    <td class="lbl">零组件名称</td>
    <td>${esc(h.partName)}</td>
    <td class="lbl">制作单位/班组</td>
    <td>${esc(h.team)}</td>
  </tr>
  <tr>
    <td class="lbl">订单号</td>
    <td>${esc(h.orderNo)}</td>
    <td class="lbl">是否首件</td>
    <td>${esc(h.isFirst ? "是" : "否")}</td>
  </tr>
  <tr>
    <td class="lbl">交检数</td>
    <td>${h.submitQty || ""}</td>
    <td class="lbl">检验数　/　是否关重件</td>
    <td>${h.inspectQty || ""}　/　${esc(h.isCritical ? "是" : "否")}</td>
  </tr>
</table>
<table class="form-table body-table">
  <thead>
    <tr>
      <th rowspan="2" style="width:7%">序号</th>
      <th rowspan="2" style="width:12%">项目</th>
      <th rowspan="2" style="width:28%">技术要求</th>
      <th colspan="${cols}">测量结果</th>
    </tr>
    <tr>${measureHead}</tr>
  </thead>
  <tbody>${rows}</tbody>
</table>
<table class="form-table footer-table">
  <tr>
    <td class="lbl" style="width:12%">判　定</td>
    <td style="width:28%">${handMarkHtml(rec.judgment || "")}</td>
    <td class="lbl" style="width:12%">检验员</td>
    <td style="width:24%">${inkSignHtml(rec.signatureData, rec.inspector || "")} ${seal}</td>
    <td class="lbl" style="width:12%">检验日期</td>
    <td style="width:12%">${handDateHtml(fmtDate(rec.inspectDate))}</td>
  </tr>
</table>
${rec.remarks ? `<div class="note">备注：${esc(rec.remarks)}</div>` : ""}`;
}

export function machPrintHtml(rec: MachDoc) {
  const h = rec.header;
  const rows = rec.items
    .map((it) => {
      const actualParts = it.actualReadings.filter(Boolean).map((r) => readingCell(it.requirement, r));
      const recheckParts = it.recheckReadings.filter(Boolean).map((r) => readingCell(it.requirement, r));
      const out =
        it.actualReadings.some((r) => readingOutOfSpec(it.requirement, r) === true) ||
        it.recheckReadings.some((r) => readingOutOfSpec(it.requirement, r) === true);
      return `<tr class="${out ? "row-out" : ""}">
        <td class="c">${it.seq}</td>
        <td>${esc(it.content)}${out ? `<div class="out-tag">超差</div>` : ""}</td>
        <td>${esc(it.requirement)}</td>
        <td class="c">${esc(it.roughness)}</td>
        <td class="c">${actualParts.join(" / ")}</td>
        <td class="c">${esc(it.roughness)}</td>
        <td class="c">${recheckParts.join(" / ")}</td>
        <td class="c">${esc(it.roughness)}</td>
        <td></td>
      </tr>`;
    })
    .join("");

  const inspectorSeal =
    rec.inspectorJudgment === "合格"
      ? qcStampHtml({
          stampNo: DEFAULTS.qcStamp,
          conclusion: "合格",
          size: "md",
          rotate: -10,
          vertical: true,
        })
      : "";

  return `
<div class="paper-head relative">
  ${companyLogoHtml()}
  <div class="paper-title-wrap">
    <div class="paper-co">中联恒通机械有限公司</div>
    <div class="paper-title">机械加工检测项目记录表</div>
  </div>
  <div class="form-no top-right">编号: ${esc(rec.formNo)}</div>
  <div class="flag-stamps">
    ${flagStampHtml("首件", !!h.isFirst)}
    ${flagStampHtml("关重件", !!h.isCritical)}
  </div>
</div>
<table class="form-table head-table">
  <tr>
    <td class="lbl">是否关重件</td><td class="c">${yn(!!h.isCritical)}</td>
    <td class="lbl">是否首件</td><td class="c">${yn(!!h.isFirst)}</td>
    <td class="lbl">NO</td><td></td>
  </tr>
  <tr>
    <td class="lbl">零件名称</td><td>${esc(h.partName)}</td>
    <td class="lbl">零件图号</td><td>${esc(h.partNo)}</td>
    <td class="lbl">订单号</td><td>${esc(h.orderNo)}</td>
  </tr>
  <tr>
    <td class="lbl">可追溯性编号</td><td>${esc(h.traceNo)}</td>
    <td class="lbl">加工日期</td><td colspan="3">${esc(fmtDate(h.processDate))}</td>
  </tr>
</table>
<table class="form-table body-table">
  <thead>
    <tr>
      <th rowspan="2" style="width:5%">序号</th>
      <th rowspan="2" style="width:14%">检测内容</th>
      <th rowspan="2" style="width:16%">图纸技术要求</th>
      <th rowspan="2" style="width:7%">粗糙度</th>
      <th colspan="2">加工者</th>
      <th colspan="2">检验员</th>
      <th rowspan="2" style="width:8%">备注</th>
    </tr>
    <tr>
      <th style="width:12%">实测值</th>
      <th style="width:7%">粗糙度</th>
      <th style="width:12%">复验值</th>
      <th style="width:7%">粗糙度</th>
    </tr>
  </thead>
  <tbody>${rows}</tbody>
</table>
<table class="form-table footer-table">
  <tr>
    <td class="lbl" style="width:10%">外观质量</td>
    <td style="width:12%">${handMarkHtml(rec.appearance || "")}</td>
    <td class="lbl" style="width:10%">加工者判定</td>
    <td style="width:12%">${handMarkHtml(rec.operatorJudgment || "")}</td>
    <td class="lbl" style="width:8%">加工者</td>
    <td style="width:14%"><div class="sign-stack">${handSignHtml(rec.operator || "", "lg")}${handDateHtml(fmtDate(rec.operatorTime))}</div></td>
    <td class="lbl" style="width:8%">检验员</td>
    <td style="width:16%">
      <div class="qc-cell">
        ${handMarkHtml(rec.inspectorJudgment || "")}
        ${inspectorSeal}
        <div class="sign-stack">${inkSignHtml(rec.signatureData, rec.inspector || "")}${handDateHtml(fmtDate(rec.inspectorTime))}</div>
      </div>
    </td>
  </tr>
</table>
${rec.remarks ? `<div class="note">备注：${esc(rec.remarks)}</div>` : ""}`;
}
