function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function seedOf(s: string) {
  let n = 0;
  for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) >>> 0;
  return n;
}

/** 手写签名：行楷 + 逐字轻微倾斜位移，贴近笔迹 */
export function handSignHtml(name: string, size: "sm" | "md" | "lg" = "md") {
  const text = (name || "").trim();
  if (!text) return "";
  const seed = seedOf(text);
  const fs = size === "lg" ? 18 : size === "sm" ? 13 : 15;
  const chars = [...text]
    .map((ch, i) => {
      const rot = ((seed + i * 19) % 9) - 4;
      const dy = ((seed + i * 11) % 5) - 2;
      const dx = ((seed + i * 7) % 3) - 1;
      return `<span class="sign-ch" style="transform:rotate(${rot}deg) translate(${dx}px,${dy}px)">${esc(ch)}</span>`;
    })
    .join("");
  return `<span class="sign-ink sign-${size}" style="font-size:${fs}px">${chars}</span>`;
}

/** 手写结论文字（合格等） */
export function handMarkHtml(text: string, size: "sm" | "md" = "md") {
  const t = (text || "").trim();
  if (!t) return "";
  const seed = seedOf(t);
  const rot = (seed % 7) - 3;
  const cls = size === "sm" ? "hand-mark hand-mark-sm" : "hand-mark";
  return `<span class="${cls}" style="transform:rotate(${rot}deg)">${esc(t)}</span>`;
}

/** 手写日期 */
export function handDateHtml(text: string) {
  const t = (text || "").trim();
  if (!t) return "";
  return `<span class="hand-date">${esc(t)}</span>`;
}
