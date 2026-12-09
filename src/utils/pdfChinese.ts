import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const PAGE_STYLE = `
  * { box-sizing: border-box; }
  body { margin: 0; }
  .sheet {
    width: 794px;
    padding: 18px 20px 24px;
    background: #fff;
    color: #111;
    font-family: SimSun, "Songti SC", "Microsoft YaHei", serif;
    font-size: 11px;
    line-height: 1.35;
  }
  .paper-head {
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    min-height: 36px;
    margin-bottom: 4px;
  }
  .paper-head.relative { min-height: 52px; }
  .co-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: #2a2a2a;
    color: #fff;
    font-family: "Microsoft YaHei", SimHei, sans-serif;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 1px;
    padding: 6px 10px;
    border-radius: 2px;
    flex-shrink: 0;
  }
  .paper-title-wrap { flex: 1; text-align: center; }
  .paper-co { font-size: 15px; font-weight: 700; line-height: 1.2; }
  .paper-title {
    flex: 1;
    text-align: center;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 2px;
  }
  .paper-title-wrap .paper-title { font-size: 16px; margin-top: 2px; }
  .paper-sub {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 2px 0 6px;
    font-size: 11px;
  }
  .form-no { font-size: 11px; color: #222; white-space: nowrap; }
  .form-no.top-right {
    position: absolute;
    right: 0;
    top: 0;
  }
  .flag-stamps {
    position: absolute;
    right: 8px;
    top: 22px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-end;
  }
  .stamp-qc, .stamp-flag {
    display: inline-block;
    vertical-align: middle;
    line-height: 0;
    opacity: 0.92;
  }
  .stamp-qc-v { margin-left: 4px; }
  .form-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    margin-bottom: 0;
  }
  .form-table th, .form-table td {
    border: 1px solid #111;
    padding: 3px 5px;
    vertical-align: middle;
    word-break: break-word;
  }
  .form-table th {
    background: #fff;
    font-weight: 700;
    text-align: center;
    font-size: 11px;
  }
  .form-table .lbl {
    background: #fff;
    font-weight: 700;
    text-align: center;
    white-space: nowrap;
    width: 11%;
  }
  .form-table .c { text-align: center; }
  .form-table .content { font-size: 10.5px; line-height: 1.35; }
  .head-table td { height: 26px; }
  .body-table th { height: 24px; }
  .body-table td { min-height: 28px; height: 28px; }
  .footer-table td { height: 40px; }
  .note {
    margin: 6px 0;
    font-size: 10.5px;
    color: #222;
  }
  .section-title {
    text-align: center;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 4px;
    margin: 8px 0 4px;
  }
  .sign-ink, .hand-mark, .hand-date {
    font-family: "STXingkai", "华文行楷", "FZShuTi", "KaiTi", "STKaiti", cursive;
    color: #1a2744;
    font-weight: 400;
    line-height: 1;
  }
  .sign-ink {
    display: inline-flex;
    align-items: flex-end;
    white-space: nowrap;
  }
  .sign-ch {
    display: inline-block;
    transform-origin: center bottom;
  }
  .hand-mark {
    display: inline-block;
    font-size: 15px;
    transform-origin: center center;
  }
  .hand-mark-sm { font-size: 13px; }
  .hand-date {
    display: block;
    font-size: 11px;
    margin-top: 2px;
    letter-spacing: 0.5px;
    opacity: 0.95;
  }
  .sign-stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    line-height: 1.15;
  }
  .qc-cell {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
    justify-content: center;
    min-height: 26px;
  }
  .qc-meta { text-align: center; line-height: 1.15; }
  .ink-sign {
    display: inline-block;
    height: 36px;
    max-width: 110px;
    object-fit: contain;
    vertical-align: middle;
  }
  .out-mark { color: #c41e3a; font-weight: 700; }
  .out-tag {
    color: #c41e3a;
    font-size: 10px;
    font-weight: 700;
    margin-top: 2px;
  }
  .row-out td { background: #fff7f7; }
`;

export async function downloadChinesePdf(filename: string, bodyHtml: string, landscape = false) {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;z-index:-1;";
  const width = landscape ? 1123 : 794;
  host.innerHTML = `<div class="sheet" style="width:${width}px">${bodyHtml}</div>`;
  const style = document.createElement("style");
  style.textContent = PAGE_STYLE;
  host.prepend(style);
  document.body.appendChild(host);

  try {
    const sheet = host.querySelector(".sheet") as HTMLElement;
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    // 等行楷等手写字体/SVG 就绪
    try {
      await Promise.race([
        document.fonts.load('16px "STXingkai"'),
        document.fonts.load('16px "华文行楷"'),
        document.fonts.load('16px KaiTi'),
        new Promise((r) => setTimeout(r, 120)),
      ]);
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
    await new Promise((r) => setTimeout(r, 40));
    const canvas = await html2canvas(sheet, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      windowWidth: width,
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    const pdf = new jsPDF({
      orientation: landscape ? "landscape" : "portrait",
      unit: "pt",
      format: "a4",
    });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;

    const imgW = usableW;
    const imgH = (canvas.height * usableW) / canvas.width;

    if (imgH <= usableH) {
      pdf.addImage(imgData, "JPEG", margin, margin, imgW, imgH);
    } else {
      const pageCanvas = document.createElement("canvas");
      const pageCtx = pageCanvas.getContext("2d");
      if (!pageCtx) throw new Error("canvas unsupported");

      const slicePx = Math.floor((usableH / imgH) * canvas.height);
      let offset = 0;
      let page = 0;
      while (offset < canvas.height) {
        const h = Math.min(slicePx, canvas.height - offset);
        pageCanvas.width = canvas.width;
        pageCanvas.height = h;
        pageCtx.fillStyle = "#fff";
        pageCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        pageCtx.drawImage(canvas, 0, offset, canvas.width, h, 0, 0, canvas.width, h);
        const sliceData = pageCanvas.toDataURL("image/jpeg", 0.95);
        const sliceH = (h * usableW) / canvas.width;
        if (page > 0) pdf.addPage();
        pdf.addImage(sliceData, "JPEG", margin, margin, usableW, sliceH);
        offset += h;
        page += 1;
      }
    }

    pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
  } finally {
    document.body.removeChild(host);
  }
}
