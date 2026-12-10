import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * 基本信息与检验区同屏：整页上滑收起基本信息；检验标题+项目为同一卡片，仅项目列表滚动。
 */
export function DetailFormShell({
  baseInfo,
  sectionTitle,
  sectionMeta,
  list,
  children,
}: {
  baseInfo: (compact: boolean) => ReactNode;
  sectionTitle: string;
  sectionMeta?: ReactNode;
  list: ReactNode;
  children?: ReactNode;
}) {
  const [compact, setCompact] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const compactRef = useRef(false);
  const touchYRef = useRef<number | null>(null);

  compactRef.current = compact;

  const collapse = () => {
    if (compactRef.current) return;
    compactRef.current = true;
    setCompact(true);
  };

  const expand = () => {
    if (!compactRef.current) return;
    const listEl = scrollRef.current;
    if (listEl && listEl.scrollTop > 2) return;
    compactRef.current = false;
    setCompact(false);
  };

  useEffect(() => {
    const root = rootRef.current;
    const listEl = scrollRef.current;
    if (!root || !listEl) return;

    const onListScroll = () => {
      const y = listEl.scrollTop;
      if (y > 8) collapse();
      else if (y <= 1) expand();
    };

    const onWheel = (e: WheelEvent) => {
      // 向下滚内容 / 指向上滑 → 收起
      if (e.deltaY > 6) {
        collapse();
        return;
      }
      // 回顶方向且列表已在顶部 → 展开
      if (e.deltaY < -6 && listEl.scrollTop <= 1) {
        expand();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      const start = touchYRef.current;
      const y = e.touches[0]?.clientY;
      if (start == null || y == null) return;
      const dy = start - y; // >0 手指上滑
      if (dy > 14) {
        collapse();
        touchYRef.current = y;
        return;
      }
      if (dy < -14 && listEl.scrollTop <= 1) {
        expand();
        touchYRef.current = y;
      }
    };

    const onTouchEnd = () => {
      touchYRef.current = null;
    };

    listEl.addEventListener("scroll", onListScroll, { passive: true });
    root.addEventListener("wheel", onWheel, { passive: true });
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: true });
    root.addEventListener("touchend", onTouchEnd, { passive: true });
    root.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      listEl.removeEventListener("scroll", onListScroll);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchmove", onTouchMove);
      root.removeEventListener("touchend", onTouchEnd);
      root.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  return (
    <main
      ref={rootRef}
      className="mobile-body tight-body form-page form-page-split"
    >
      <div className="form-chrome">{baseInfo(compact)}</div>

      <section className={`inspect-panel${compact ? " is-compact" : ""}`}>
        <div className="inspect-panel-head">
          <div className="section-head row between">
            <span>{sectionTitle}</span>
            {sectionMeta != null ? (
              <span className="section-head-meta">{sectionMeta}</span>
            ) : null}
          </div>
        </div>
        <div className="inspect-panel-scroll" ref={scrollRef}>
          <div className={`inspect-panel-list${compact ? " is-compact" : ""}`}>
            {list}
          </div>
        </div>
      </section>

      {children ? <div className="form-after-panel">{children}</div> : null}
    </main>
  );
}
