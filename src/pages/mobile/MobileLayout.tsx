import { Outlet, useLocation } from "react-router-dom";
import { ToastHost } from "../../components/Toast";

export function MobileLayout() {
  const loc = useLocation();
  const onDoc = /\/m\/(flow|struct|mach)\//.test(loc.pathname);
  return (
    <div className={`mobile-shell ${onDoc ? "form-mode" : "list-mode"}`}>
      <ToastHost />
      <Outlet />
    </div>
  );
}
