import fs from "fs";
import path from "path";

const structDir = path.resolve("../_extract/struct");
const outFile = path.resolve("src/data/catalog-struct.json");

function isProject(s) {
  if (!s || s === "项目" || s === "序号") return false;
  return /长度|高度|宽度|开档|中心距|内径|平面度|焊缝|对角线|件号|丝孔|法兰|外径|主视图|俯视图|左视图|放大/.test(
    s,
  );
}

function parseTable(file) {
  const raw = fs.readFileSync(file, "utf8");
  const lines = raw.split(/\r?\n/).map((l) => l.split("\t"));
  let partNo = "";
  let partName = "";
  const items = [];
  let afterHeader = false;

  for (const cols of lines) {
    const c0 = (cols[0] || "").trim();
    const c1 = (cols[1] || "").trim();
    const c2 = (cols[2] || "").trim();
    const joined = cols.join(" ");

    if (joined.includes("判 定") || (c0.includes("判定") && !c2) || c0.includes("检验员")) break;

    if (c0.includes("零（组）件号") || c0.includes("零(组)件号")) {
      if (/^\d{8,}$/.test(c1)) partNo = c1;
      else if (c1 && !/^\d+$/.test(c1)) partName = c1; // swapped
    }
    if (c0.includes("零组件名称") || c0.includes("零件名称")) {
      if (/^\d{8,}$/.test(c1)) partNo = c1; // swapped
      else if (c1 && c1.length < 40) partName = c1;
    }
    if (c0 === "序号" || (c0.includes("序号") && c1.includes("项目"))) {
      afterHeader = true;
      continue;
    }
    if (!afterHeader) continue;
    if (c1 === "1" && c2 === "2") continue; // subheader 1 2 3 4 5

    if (isProject(c1) && c2) {
      items.push({ seq: items.length + 1, project: c1, requirement: c2 });
    } else if (/^\d+$/.test(c0) && isProject(c1) && c2) {
      items.push({ seq: Number(c0), project: c1, requirement: c2 });
    }
  }

  // swap fix for 横移机架
  if (partName && /^\d{8,}$/.test(partName) && partNo && !/^\d{8,}$/.test(partNo)) {
    const tmp = partName;
    partName = partNo;
    partNo = tmp;
  }
  if (partName === "横移机架") partNo = "29228600600001";
  if (partNo === "29229600600001") {
    partNo = "29228600600001";
    partName = partName || "横移机架";
  }

  if (!partNo || !partName || !items.length) return null;
  return {
    id: `struct-${partNo}`,
    type: "struct",
    formNo: "ZLHT/QR8.6-9",
    partName,
    partNo,
    items,
  };
}

const files = fs
  .readdirSync(structDir)
  .filter((f) => /^table_\d+\.tsv$/.test(f))
  .sort();
const catalog = [];
const seen = new Set();
for (const f of files) {
  const rec = parseTable(path.join(structDir, f));
  if (!rec) {
    console.warn("skip", f);
    continue;
  }
  if (seen.has(rec.partNo)) {
    console.warn("dup", rec.partNo, f);
    continue;
  }
  seen.add(rec.partNo);
  catalog.push(rec);
}
catalog.sort((a, b) => a.partNo.localeCompare(b.partNo));
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(catalog, null, 2), "utf8");
console.log(`Wrote ${catalog.length} struct templates`);
for (const c of catalog) console.log(`  ${c.partNo} ${c.partName} items=${c.items.length}`);
