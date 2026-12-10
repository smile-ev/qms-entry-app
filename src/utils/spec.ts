export type SpecBound =
  | { kind: "none" }
  | { kind: "range"; min: number; max: number; nom?: number }
  | { kind: "max"; max: number }
  | { kind: "min"; min: number };

function normReq(s: string) {
  return s
    .replace(/／/g, "/")
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .replace(/＋/g, "+")
    .replace(/－|—|–/g, "-")
    .replace(/\s+/g, "");
}

/** 从技术要求解析数值范围 */
export function parseSpec(requirement: string): SpecBound {
  const s = normReq(requirement || "");
  if (!s || /焊缝|外观|目视|探伤|去毛刺|倒角|铁屑/.test(s)) return { kind: "none" };

  // 13408±5 / Φ1900±3 / 0.42±0.02
  let m = s.match(/[ΦφR]?(-?[\d.]+)±([\d.]+)/);
  if (m) {
    const nom = Number(m[1]);
    const tol = Number(m[2]);
    if (Number.isFinite(nom) && Number.isFinite(tol)) {
      return { kind: "range", min: nom - tol, max: nom + tol, nom };
    }
  }

  // <0.05 / ≤0.05
  m = s.match(/^[<>≤≥]?[ΦφR]?(?:[<≤])([\d.]+)/) || s.match(/[<≤]([\d.]+)/);
  if (m && /[<≤]/.test(s) && !/[>≥]/.test(s.slice(0, s.indexOf(m[1]) + 1))) {
    const max = Number(m[1]);
    if (Number.isFinite(max) && (s.includes("<") || s.includes("≤"))) {
      return { kind: "max", max };
    }
  }
  if (/^[<>]?[ΦφR]?[<≤]([\d.]+)/.test(s) || /[<≤]([\d.]+)%?$/.test(s)) {
    const mm = s.match(/[<≤]([\d.]+)/);
    if (mm) return { kind: "max", max: Number(mm[1]) };
  }

  // >0.05 / ≥0.05
  if (/[>≥]([\d.]+)/.test(s) && !/[±]/.test(s)) {
    const mm = s.match(/[>≥]([\d.]+)/);
    if (mm) return { kind: "min", min: Number(mm[1]) };
  }

  // 40(+5/0) / 280(0/-1) / 418(+0.5/+0.2)
  m = s.match(/[ΦφR]?(-?[\d.]+)\(([+-]?[\d.]+)\/([+-]?[\d.]+)\)/);
  if (m) {
    const nom = Number(m[1]);
    const up = Number(m[2]);
    const down = Number(m[3]);
    if ([nom, up, down].every(Number.isFinite)) {
      const hi = nom + Math.max(up, down);
      const lo = nom + Math.min(up, down);
      return { kind: "range", min: lo, max: hi, nom };
    }
  }

  // 418+0.5+0.2 形式少见，忽略
  return { kind: "none" };
}

/** 从实测字符串提取数值（忽略 Φ、单位等） */
export function parseReadingValue(raw: string): number | null {
  const t = (raw || "").trim();
  if (!t || /合格|不合格|✓|√|通过/.test(t)) return null;
  const m = t.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

export function isValueInSpec(spec: SpecBound, value: number): boolean {
  if (spec.kind === "none") return true;
  if (spec.kind === "max") return value <= spec.max;
  if (spec.kind === "min") return value >= spec.min;
  return value >= spec.min && value <= spec.max;
}

/** 单格是否超差；无法判定返回 null */
export function readingOutOfSpec(requirement: string, reading: string): boolean | null {
  const spec = parseSpec(requirement);
  if (spec.kind === "none") return null;
  const v = parseReadingValue(reading);
  if (v == null) return null;
  return !isValueInSpec(spec, v);
}

export type ItemSpecStatus = "empty" | "ok" | "out";

/** 多项实测综合状态：有一格超差→超差；有值且未超差→正常；全空→empty */
export function readingsSpecStatus(requirement: string, readings: string[]): ItemSpecStatus {
  const filled = readings.filter((r) => r.trim());
  if (!filled.length) return "empty";
  let anyOut = false;
  let anyChecked = false;
  for (const r of filled) {
    const out = readingOutOfSpec(requirement, r);
    if (out === true) anyOut = true;
    if (out !== null) anyChecked = true;
  }
  if (anyOut) return "out";
  if (!anyChecked) return "ok"; // 定性填写视为正常
  return "ok";
}

const CIRCLED_NUMS = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";

/** 1 → ①；超出范围回退阿拉伯数字 */
export function circledIndex(i: number): string {
  return CIRCLED_NUMS[i] ?? String(i + 1);
}

export function formatReadingSummary(readings: string[], prefix = "实测"): string {
  return readings
    .map((r, i) =>
      r.trim() ? `${prefix}${readings.length > 1 ? circledIndex(i) : ""} ${r.trim()}` : "",
    )
    .filter(Boolean)
    .join("　");
}

function formatNom(n: number): string {
  if (!Number.isFinite(n)) return "";
  // 去掉多余尾零，如 200.000 → 200，0.072 保留
  const s = String(n);
  if (s.includes("e") || s.includes("E")) return n.toFixed(3).replace(/\.?0+$/, "");
  return s;
}

/** 按技术要求生成默认实测值（名义尺寸；定性项为「合格」） */
export function defaultReadingFromRequirement(requirement: string): string {
  const raw = (requirement || "").trim();
  if (!raw) return "";
  const s = normReq(raw);

  if (/去毛刺|倒角|铁屑|外观|目视|探伤|焊缝/.test(s)) return "合格";
  // 螺孔/均布类无单值公差时，记合格
  if (/M\d/.test(s) && !/[±(]/.test(s)) return "合格";

  const spec = parseSpec(raw);
  if (spec.kind === "range" && spec.nom != null) return formatNom(spec.nom);
  if (spec.kind === "max") return formatNom(spec.max);
  if (spec.kind === "min") return formatNom(spec.min);

  const plain =
    s.match(/[ΦφR](-?[\d.]+)/) ||
    s.match(/[×xX]\((-?[\d.]+)\)/) ||
    s.match(/[×xX](-?[\d.]+)/) ||
    s.match(/^(-?[\d.]+)$/);
  if (plain) {
    const n = Number(plain[1]);
    if (Number.isFinite(n)) return formatNom(n);
  }

  return "合格";
}
