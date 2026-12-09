import { DEFAULTS } from "./defaults";

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** 解析检号，如 检02 / 02 → { label:检, no:02 } */
export function parseQcStamp(stamp?: string) {
  const raw = (stamp || DEFAULTS.qcStamp).trim();
  const m = raw.match(/检?\s*([0-9]+)/);
  return { label: "检", no: m?.[1] || "02", raw: raw.startsWith("检") ? raw : `检${m?.[1] || "02"}` };
}

/**
 * 默认检号章（仿附件红印）：双线矩形框，左侧「检」右侧编号。
 * 合格时使用；不合格/空不盖章。
 */
export function qcStampHtml(opts?: {
  stampNo?: string;
  conclusion?: string;
  size?: "sm" | "md" | "lg";
  rotate?: number;
  vertical?: boolean;
}) {
  const conclusion = opts?.conclusion ?? "合格";
  if (conclusion !== "合格") return "";

  const { label, no } = parseQcStamp(opts?.stampNo);
  const size = opts?.size ?? "md";
  const rotate = opts?.rotate ?? -6;
  const vertical = opts?.vertical ?? false;

  const dims =
    size === "sm"
      ? { w: 42, h: 26, fs: 13 }
      : size === "lg"
        ? { w: 64, h: 38, fs: 20 }
        : { w: 52, h: 30, fs: 15 };

  if (vertical) {
    const w = size === "lg" ? 28 : size === "sm" ? 18 : 22;
    const h = size === "lg" ? 54 : size === "sm" ? 34 : 42;
    const fs = size === "lg" ? 16 : size === "sm" ? 11 : 13;
    return `
<span class="stamp-qc stamp-qc-v" style="width:${w}px;height:${h}px;transform:rotate(${rotate}deg);">
  <svg viewBox="0 0 40 80" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" aria-label="${esc(label + no)}">
    <rect x="2" y="2" width="36" height="76" fill="none" stroke="#c41e3a" stroke-width="2.4"/>
    <rect x="5.5" y="5.5" width="29" height="69" fill="none" stroke="#c41e3a" stroke-width="1.1"/>
    <text x="20" y="34" text-anchor="middle" fill="#c41e3a"
      font-size="${fs + 4}" font-family="SimHei, Microsoft YaHei, sans-serif" font-weight="700">${esc(label)}</text>
    <text x="20" y="62" text-anchor="middle" fill="#c41e3a"
      font-size="${fs + 2}" font-family="SimHei, Microsoft YaHei, sans-serif" font-weight="700">${esc(no)}</text>
  </svg>
</span>`;
  }

  return `
<span class="stamp-qc" style="width:${dims.w}px;height:${dims.h}px;transform:rotate(${rotate}deg);">
  <svg viewBox="0 0 90 52" width="${dims.w}" height="${dims.h}" xmlns="http://www.w3.org/2000/svg" aria-label="${esc(label + no)}">
    <rect x="2" y="2" width="86" height="48" fill="none" stroke="#c41e3a" stroke-width="2.6"/>
    <rect x="6" y="6" width="78" height="40" fill="none" stroke="#c41e3a" stroke-width="1.2"/>
    <text x="28" y="34" text-anchor="middle" fill="#c41e3a"
      font-size="${dims.fs + 4}" font-family="SimHei, Microsoft YaHei, sans-serif" font-weight="700">${esc(label)}</text>
    <text x="62" y="34" text-anchor="middle" fill="#c41e3a"
      font-size="${dims.fs + 2}" font-family="SimHei, Microsoft YaHei, sans-serif" font-weight="700">${esc(no)}</text>
  </svg>
</span>`;
}

/** 机加表头用：首件 / 关重件 红框章 */
export function flagStampHtml(text: string, show: boolean) {
  if (!show) return "";
  return `
<span class="stamp-flag" style="transform:rotate(-4deg);">
  <svg viewBox="0 0 120 48" width="78" height="32" xmlns="http://www.w3.org/2000/svg" aria-label="${esc(text)}">
    <rect x="2" y="2" width="116" height="44" fill="none" stroke="#c41e3a" stroke-width="3"/>
    <rect x="7" y="7" width="106" height="34" fill="none" stroke="#c41e3a" stroke-width="1.2"/>
    <text x="60" y="33" text-anchor="middle" fill="#c41e3a"
      font-size="22" font-family="SimHei, Microsoft YaHei, sans-serif" font-weight="700"
      letter-spacing="4">${esc(text)}</text>
  </svg>
</span>`;
}

/** 公司 logo 小黑块 */
export function companyLogoHtml() {
  return `<span class="co-logo">中联恒通</span>`;
}
