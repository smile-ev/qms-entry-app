import fs from "fs";
import path from "path";

const flowDir = path.resolve("../_extract/flow");
const outFile = path.resolve("src/data/catalog-flow.json");

const PART_NOS = {
  基本臂: "29220200000001",
  基本臂焊接: "29220200000001",
  起竖臂: "29220400000001",
  起竖臂焊接: "29220400000001",
  转台焊接: "29221600200001",
  车架焊接: "29224200200001",
  车架前段焊接: "29224200210001",
  车架中段焊接: "29224200220001",
  车架后段焊接: "29224200230001",
  左前活动支腿一: "29223100200001",
  右前活动支腿一: "29223100600001",
  左前活动支腿二: "29223100400001",
  右前活动支腿二: "29223100800001",
  左后活动支腿一: "29223101000001",
  右后活动支腿一: "29223101400001",
  左后活动支腿二: "29223101200001",
  右后活动支腿二: "29223101600001",
  调平转台: "29228600200001",
  滑动机架: "29228600400001",
  横移机架: "29228600600001",
  吊梁本体: "29228600800001",
  第一伸缩吊梁: "29228601000001",
  第二伸缩吊梁: "29228601200001",
  旋锁机架: "29228601400001",
  转接机架: "29228601600001",
};

function parseTsv(file) {
  const raw = fs.readFileSync(file, "utf8");
  const lines = raw.split(/\r?\n/).map((l) => l.split("\t"));
  const base = path.basename(file, ".tsv").trim();
  let partName = base;
  let partNo = PART_NOS[base] || PART_NOS[base.replace(/\s+$/, "")] || "";
  const steps = [];

  let inSteps = false;
  for (const cols of lines) {
    const c0 = (cols[0] || "").trim();
    const joined = cols.join(" ");
    if (
      c0.startsWith("注") ||
      c0.includes("完工判定") ||
      joined.replace(/\s/g, "").includes("具体问题记录表")
    ) {
      break;
    }

    // header: 零件名称 row
    if (c0.includes("零件名称") || (cols[1] || "").includes("零件名称")) {
      const name = (cols[2] || cols[1] || "").trim();
      if (name && !name.includes("零件") && name.length < 40) partName = name;
    }
    if (c0.includes("零件图号") || (cols[1] || "").includes("零件图号")) {
      const no = (cols[2] || "").trim();
      if (/^\d{8,}$/.test(no)) partNo = no;
    }
    if (c0 === "工序号" || joined.includes("工序号") && joined.includes("工序")) {
      inSteps = true;
      continue;
    }
    // step rows: first col numeric
    if (inSteps && /^\d+$/.test(c0)) {
      const no = c0;
      const name = (cols[1] || "").trim();
      if (!name) continue;
      let content = (cols[2] || "").trim();
      if (!content) {
        content = cols
          .slice(2, 6)
          .map((x) => x.trim())
          .filter(Boolean)
          .join(" ");
      }
      const unitCand = cols.map((x) => x.trim()).find((x) => x === "/" || x === "0505" || x === "0509");
      steps.push({
        no,
        name,
        content: content || name,
        unit: unitCand || "0505",
      });
    }
  }

  if (!partNo) partNo = PART_NOS[partName] || `UNKNOWN-${base}`;
  return {
    id: `flow-${partNo}`,
    type: "flow",
    formNo: "ZLHT/QR-8.6-40",
    partName,
    partNo,
    steps,
  };
}

const files = fs
  .readdirSync(flowDir)
  .filter((f) => f.endsWith(".tsv") && !f.startsWith("_"));
const catalog = files.map((f) => parseTsv(path.join(flowDir, f)));
catalog.sort((a, b) => a.partNo.localeCompare(b.partNo));

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(catalog, null, 2), "utf8");
console.log(`Wrote ${catalog.length} flow templates → ${outFile}`);
for (const c of catalog) {
  console.log(`  ${c.partNo} ${c.partName} steps=${c.steps.length}`);
}
