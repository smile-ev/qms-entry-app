import { NavLink, Outlet } from "react-router-dom";

export function PcLayout() {
  return (
    <div className="pc-shell">
      <aside className="pc-side">
        <div className="pc-brand">
          <div className="name">恒通 QMS 录入</div>
          <div className="meta">管理 · 导出 Excel / PDF</div>
        </div>
        <nav className="nav">
          <NavLink to="/pc" end className={({ isActive }) => (isActive ? "active" : undefined)}>
            总览
          </NavLink>
          <NavLink to="/pc/flow" className={({ isActive }) => (isActive ? "active" : undefined)}>
            工序流程卡
          </NavLink>
          <NavLink to="/pc/struct" className={({ isActive }) => (isActive ? "active" : undefined)}>
            结构件检验
          </NavLink>
          <NavLink to="/pc/mach" className={({ isActive }) => (isActive ? "active" : undefined)}>
            机加检测
          </NavLink>
          <NavLink to="/m">→ 手机录入</NavLink>
        </nav>
      </aside>
      <main className="pc-main">
        <Outlet />
      </main>
    </div>
  );
}