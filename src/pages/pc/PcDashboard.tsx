import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { exportStatsExcel } from "../../utils/export";
import { docCompletionPercent } from "../../utils/progress";
import { isActivePartDoc } from "../../utils/visibility";
import type { AnyDoc } from "../../types";

function avgPct(docs: AnyDoc[]) {
  if (!docs.length) return 0;
  return Math.round(docs.reduce((a, d) => a + docCompletionPercent(d), 0) / docs.length);
}

export function PcDashboard() {
  const { store, ready } = useStore();
  const flows = useMemo(
    () => store.flows.filter((d) => isActivePartDoc(d.header.partName)),
    [store.flows],
  );
  const structs = useMemo(
    () => store.structs.filter((d) => isActivePartDoc(d.header.partName)),
    [store.structs],
  );
  const machs = store.machs;
  const stats = useMemo(() => {
    return [
      { label: "工序流程卡", count: flows.length, pct: avgPct(flows), to: "/pc/flow" },
      { label: "结构件检验", count: structs.length, pct: avgPct(structs), to: "/pc/struct" },
      { label: "机加检测", count: machs.length, pct: avgPct(machs), to: "/pc/mach" },
    ];
  }, [flows, structs, machs]);

  if (!ready) return <div className="pc-panel">加载中…</div>;

  const all: AnyDoc[] = [...flows, ...structs, ...machs];
  const overall = all.length
    ? Math.round(all.reduce((a, d) => a + docCompletionPercent(d), 0) / all.length)
    : 0;

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 className="title">总览</h1>
          <p className="subtitle">现场录入数据汇总 · 导出与分析</p>
        </div>
        <div className="row">
          <Link to="/m" className="btn ghost">
            手机录入
          </Link>
          <button
            type="button"
            className="btn primary"
            onClick={() => exportStatsExcel(flows, structs, machs)}
          >
            导出统计 Excel
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="v">{all.length}</div>
          <div className="l">单据总数</div>
        </div>
        <div className="stat">
          <div className="v">{overall}%</div>
          <div className="l">整体平均完成度</div>
          <div className="pc-progress" style={{ maxWidth: "100%" }}>
            <i style={{ width: `${overall}%` }} />
          </div>
        </div>
      </div>

      <div className="pc-panel">
        <table className="data wide">
          <thead>
            <tr>
              <th>类型</th>
              <th>数量</th>
              <th>平均完成度</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.label}>
                <td>{s.label}</td>
                <td>{s.count}</td>
                <td>
                  <div className="row" style={{ gap: 10 }}>
                    <strong style={{ minWidth: 42 }}>{s.pct}%</strong>
                    <div className="pc-progress">
                      <i style={{ width: `${s.pct}%` }} />
                    </div>
                  </div>
                </td>
                <td>
                  <Link className="btn sm" to={s.to}>
                    查看
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
