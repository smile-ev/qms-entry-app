import { useEffect, useRef, type ReactNode } from "react";

export function ItemSheet({
  open,
  title,
  subtitle,
  meta,
  contentLabel = "填报说明",
  /** 技术要求/标准强提醒；基础信息类副标题请关 */
  emphasizeReq = false,
  statusLabel = "完成",
  from = "top",
  itemIndex,
  itemCount,
  stickyDone = false,
  onClose,
  onDone,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  /** 如：工序号 / 单位 */
  meta?: string;
  contentLabel?: string;
  emphasizeReq?: boolean;
  statusLabel?: string;
  /** top=贴近顶部大窗；bottom=底部弹层 */
  from?: "top" | "bottom";
  /** 当前项索引（0-based），与 itemCount 一起显示进度 */
  itemIndex?: number;
  itemCount?: number;
  /** 底部常驻完成按钮 */
  stickyDone?: boolean;
  onClose: () => void;
  /** 点完成；不传则等同 onClose */
  onDone?: () => void;
  children: ReactNode;
}) {
  const hasProgress =
    typeof itemIndex === "number" && typeof itemCount === "number" && itemCount > 0;
  const progressLabel = hasProgress ? `${itemIndex! + 1} / ${itemCount}` : null;
  const footerMode = stickyDone || hasProgress;
  const backdropRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollLockRef = useRef<{ y: number; body: string; html: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    const y = window.scrollY || document.documentElement.scrollTop || 0;
    scrollLockRef.current = {
      y,
      body: document.body.style.cssText,
      html: document.documentElement.style.cssText,
    };
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.position = "fixed";
    document.body.style.top = `-${y}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.body.classList.add("sheet-open");

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("sheet-open");
      const locked = scrollLockRef.current;
      if (locked) {
        document.body.style.cssText = locked.body;
        document.documentElement.style.cssText = locked.html;
        window.scrollTo(0, locked.y);
        scrollLockRef.current = null;
      }
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const backdrop = backdropRef.current;
    if (!backdrop) return;

    const onTouchMove = (e: TouchEvent) => {
      const body = bodyRef.current;
      const target = e.target as Node | null;
      if (body && target && body.contains(target)) {
        const canScroll = body.scrollHeight > body.clientHeight + 1;
        const atTop = body.scrollTop <= 0;
        const atBottom = body.scrollTop + body.clientHeight >= body.scrollHeight - 1;
        // 允许内容区正常滚动；到顶/到底继续拉时拦截，避免带动背后页面
        if (!canScroll) {
          e.preventDefault();
          return;
        }
        // 交给浏览器处理中间区域滚动
        if (!atTop && !atBottom) return;
        return;
      }
      e.preventDefault();
    };

    backdrop.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => backdrop.removeEventListener("touchmove", onTouchMove);
  }, [open]);

  if (!open) return null;

  const finish = () => (onDone ?? onClose)();
  const placed = footerMode ? "bottom" : from;

  return (
    <div
      ref={backdropRef}
      className={`sheet-backdrop ${placed === "bottom" ? "from-bottom" : "from-top"}`}
      onClick={onClose}
      role="presentation"
    >
      <div
        className={`bottom-sheet ${placed === "bottom" ? "sheet-bottom" : "sheet-top"}${
          footerMode ? " sheet-footer-mode" : ""
        }`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sheet-sticky-head">
          <div className="sheet-hero sheet-hero-simple">
            <div className="sheet-hero-top">
              <div className="sheet-hero-text">
                <span className="sheet-title">{title}</span>
                {meta ? <span className="sheet-meta">{meta}</span> : null}
                {progressLabel ? <span className="sheet-progress">{progressLabel}</span> : null}
              </div>
              {footerMode ? null : (
                <button type="button" className="sheet-done" onClick={onClose}>
                  {statusLabel}
                </button>
              )}
            </div>
          </div>

          {subtitle ? (
            emphasizeReq ? (
              <div className="sheet-callout sheet-callout-sticky sheet-req-alert" role="note">
                <div className="sheet-callout-label">{contentLabel}</div>
                <div className="sheet-callout-body sheet-req-text">{subtitle}</div>
              </div>
            ) : (
              <p className="sheet-note">
                <span className="sr-only">{contentLabel}</span>
                {subtitle}
              </p>
            )
          ) : null}
        </div>

        <div className="sheet-body" ref={bodyRef}>
          {children}
        </div>

        {footerMode ? (
          <div className="sheet-footer-bar">
            <button type="button" className="btn primary sheet-footer-done" onClick={finish}>
              {statusLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
