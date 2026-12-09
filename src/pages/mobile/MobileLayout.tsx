import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ToastHost } from "../../components/Toast";

export function MobileLayout() {
  const loc = useLocation();
  const onDoc = /\/m\/(flow|struct|mach)\//.test(loc.pathname);

  // 详情页滚到底再返回时，窗口 scrollY 还停在下方，首页壳只有一屏高，看起来内容没了
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [loc.pathname]);

  return (
    <div className={`mobile-shell ${onDoc ? "form-mode" : "list-mode"}`}>
      <ToastHost />
      <Outlet />
    </div>
  );
}
