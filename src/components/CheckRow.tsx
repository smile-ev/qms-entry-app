export function trunc(s: string, max = 48) {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

export function CheckRow({
  seq,
  title,
  requirement,
  done,
  partial,
  onClick,
}: {
  seq: number | string;
  title: string;
  requirement: string;
  done: boolean;
  partial?: boolean;
  onClick: () => void;
}) {
  const status = done ? "已填" : partial ? "部分" : "待填";
  const badgeClass = done ? "ok" : partial ? "warn" : "ghost";
  const rowClass = done ? "done" : partial ? "partial" : "";
  return (
    <button type="button" className={`check-row ${rowClass}`} onClick={onClick}>
      <span className="check-seq">{seq}</span>
      <span className="check-main">
        <span className="check-title">{title}</span>
        <span className="check-req">{trunc(requirement, 64)}</span>
      </span>
      <span className={`badge progress-badge ${badgeClass}`}>
        <span className={`status-dot ${done ? "ok" : partial ? "warn" : ""}`} />
        {status}
      </span>
      <span className="check-chevron" aria-hidden>
        ›
      </span>
    </button>
  );
}
