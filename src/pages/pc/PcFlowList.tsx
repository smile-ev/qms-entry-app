import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { exportFlowPdf, exportFlowsExcel } from "../../utils/export";
import { docCompletionPercent } from "../../utils/progress";
import { isActivePartDoc } from "../../utils/visibility";

export function PcFlowList() {
  const { store, ready } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const flows = useMemo(
    () => store.flows.filter((d) => isActivePartDoc(d.header.partName)),
    [store.flows],
  );

  if (!ready) return <div className="pc-panel">加载中…</div>;

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 className="title">工序流程卡</h1>
          <p className="subtitle">{flows.length} 份模板单据</p>
        </div>
        <button type="button" className="btn primary" onClick={() => exportFlowsExcel(flows)}>
          全部 Excel
        </button>
      </div>
      <div className="table-wrap">
        <table className="data wide">
          <thead>
            <tr>
              <th>零件名称</th>
              <th>图号</th>
              <th>订单号</th>
              <th>完成度</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {flows.map((f) => (
              <tr key={f.id}>
                <td>{f.header.partName}</td>
                <td>{f.header.partNo}</td>
                <td>{f.header.orderNo || "—"}</td>
                <td>{docCompletionPercent(f)}%</td>
                <td className="row" style={{ gap: 6 }}>
                  <Link className="btn sm" to={`/m/flow/${f.id}`}>
                    录入
                  </Link>
                  <button
                    type="button"
                    className="btn sm"
                    disabled={busy === f.id}
                    onClick={async () => {
                      setBusy(f.id);
                      try {
                        await exportFlowPdf(f);
                      } finally {
                        setBusy(null);
                      }
                    }}
                  >
                    PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}