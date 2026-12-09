import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { exportStructPdf, exportStructsExcel } from "../../utils/export";
import { docCompletionPercent } from "../../utils/progress";
import { isActivePartDoc } from "../../utils/visibility";

export function PcStructList() {
  const { store, ready } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const structs = useMemo(
    () => store.structs.filter((d) => isActivePartDoc(d.header.partName)),
    [store.structs],
  );

  if (!ready) return <div className="pc-panel">加载中…</div>;

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 className="title">结构件检验</h1>
          <p className="subtitle">{structs.length} 份模板单据</p>
        </div>
        <button type="button" className="btn primary" onClick={() => exportStructsExcel(structs)}>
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
            {structs.map((d) => (
              <tr key={d.id}>
                <td>{d.header.partName}</td>
                <td>{d.header.partNo}</td>
                <td>{d.header.orderNo || "—"}</td>
                <td>{docCompletionPercent(d)}%</td>
                <td className="row" style={{ gap: 6 }}>
                  <Link className="btn sm" to={`/m/struct/${d.id}`}>
                    录入
                  </Link>
                  <button
                    type="button"
                    className="btn sm"
                    disabled={busy === d.id}
                    onClick={async () => {
                      setBusy(d.id);
                      try {
                        await exportStructPdf(d);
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