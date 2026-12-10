import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

function getSheetPortalRoot() {
  const id = "sheet-portal-root";
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    // 挂在 html 下、body 外，避免 body 滚动锁（position:fixed）把遮罩裁出断层
    document.documentElement.appendChild(el);
  }
  return el;
}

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
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollLockRef = useRef<{ y: number; body: string; html: string } | null>(null);
  const focusTimersRef = useRef<number[]>([]);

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
    // 只锁滚动，不裁 body 高度。裁成视口高 + top:-scrollY 会在列表下半区打开时
    // 让底层/遮罩盖不全，底部出现断层。
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.position = "fixed";
    document.body.style.top = `-${y}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.maxWidth = "100%";
    document.body.style.height = "";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.body.classList.add("sheet-open");

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("sheet-open");
      // 问题弹窗叠在检查项弹窗上时，关掉上层不要把下层的锁一起清掉
      if (document.querySelectorAll(".sheet-backdrop").length > 1) {
        document.body.classList.add("sheet-open");
      }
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

  // iOS / 微信：把弹层钉在 visualViewport 内，并强制滚动焦点控件到键盘上方
  useEffect(() => {
    if (!open) return;
    const backdrop = backdropRef.current;
    const sheet = sheetRef.current;
    const body = bodyRef.current;
    if (!backdrop || !sheet || !body) return;

    const clearFocusTimers = () => {
      focusTimersRef.current.forEach((id) => window.clearTimeout(id));
      focusTimersRef.current = [];
    };

    const isField = (el: Element | null): el is HTMLElement =>
      !!el &&
      (el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement);

    const resetViewportPin = () => {
      backdrop.classList.remove("keyboard-open");
      sheet.style.maxHeight = "";
      sheet.style.height = "";
      sheet.style.minHeight = "";
      sheet.style.transform = "";
      sheet.style.marginBottom = "";
      sheet.classList.remove("keyboard-open");
      sheet.style.removeProperty("--keyboard-inset");
      sheet.style.removeProperty("--sheet-vv-height");
    };

    const scrollFieldIntoView = () => {
      const el = document.activeElement;
      if (!isField(el) || !body.contains(el)) return;

      const vv = window.visualViewport;
      const vvTop = vv?.offsetTop ?? 0;
      const vvBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
      const footer = sheet.querySelector(".sheet-footer-bar") as HTMLElement | null;
      const footerTop = footer?.getBoundingClientRect().top ?? vvBottom;
      const safeBottom = Math.min(footerTop, vvBottom) - 12;
      const safeTop = Math.max(vvTop + 8, body.getBoundingClientRect().top + 4);
      const rect = el.getBoundingClientRect();
      const room = safeBottom - safeTop;
      if (rect.height > room) {
        body.scrollTop += rect.top - safeTop;
        return;
      }
      if (rect.bottom > safeBottom) {
        body.scrollTop += rect.bottom - safeBottom + 16;
      } else if (rect.top < safeTop) {
        body.scrollTop -= safeTop - rect.top + 8;
      }
    };

    // 弹层打开时的布局高度。键盘弹出后 innerHeight / visualViewport 会变小，不能再用变小后的值当全屏。
    const baseHeight = window.innerHeight || document.documentElement.clientHeight;

    const pinToVisualViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        resetViewportPin();
        return;
      }

      const vk = (
        navigator as Navigator & { virtualKeyboard?: { boundingRect?: { height: number } } }
      ).virtualKeyboard;
      const vkHeight = Math.round(vk?.boundingRect?.height ?? 0);
      const vvBottom = vv.offsetTop + vv.height;
      // 只认实测到的键盘高度。按比例猜会把弹层截短，底下漏出单据列表。
      const covered = Math.max(
        0,
        Math.round(baseHeight - vvBottom),
        Math.round(baseHeight - window.innerHeight),
        vkHeight,
      );
      const focused = isField(document.activeElement) && body.contains(document.activeElement);

      if (covered < 120) {
        resetViewportPin();
        if (focused) scrollFieldIntoView();
        return;
      }

      const visibleH = Math.max(180, Math.round(Math.min(vv.height, baseHeight - covered)));

      // 遮罩始终铺满，避免底下露出列表；只把弹层底部抬到键盘上沿
      backdrop.classList.add("keyboard-open");
      sheet.classList.add("keyboard-open");
      sheet.style.setProperty("--keyboard-inset", `${covered}px`);
      sheet.style.setProperty("--sheet-vv-height", `${visibleH}px`);
      sheet.style.marginBottom = `${covered}px`;
      sheet.style.maxHeight = `${visibleH}px`;
      sheet.style.minHeight = "0";
      sheet.style.height = "auto";
      sheet.style.transform = "none";
      if (sheet.scrollHeight > visibleH) {
        sheet.style.height = `${visibleH}px`;
      }

      // 有的浏览器里 fixed 已经跟着可视区缩短，再抬一次会在弹层和键盘之间留空
      requestAnimationFrame(() => {
        const now = window.visualViewport;
        if (!now) return;
        const gap = Math.round(now.height - sheet.getBoundingClientRect().bottom);
        if (gap > 24) {
          const current = parseFloat(sheet.style.marginBottom) || 0;
          sheet.style.marginBottom = `${Math.max(0, current - gap)}px`;
        }
        scrollFieldIntoView();
      });
    };

    const scheduleAdjust = () => {
      clearFocusTimers();
      // iOS 键盘动画约 250–500ms，多拍校正
      focusTimersRef.current = [0, 50, 150, 300, 450, 700, 1000].map((ms) =>
        window.setTimeout(() => {
          pinToVisualViewport();
          scrollFieldIntoView();
        }, ms),
      );
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!isField(e.target as Element)) return;
      pinToVisualViewport();
      scheduleAdjust();
    };

    const onFocusOut = () => {
      clearFocusTimers();
      focusTimersRef.current = [
        window.setTimeout(() => {
          const active = document.activeElement;
          if (!isField(active) || !body.contains(active)) {
            resetViewportPin();
          }
        }, 120),
      ];
    };

    pinToVisualViewport();
    body.addEventListener("focusin", onFocusIn);
    body.addEventListener("focusout", onFocusOut);
    // capture 更早接到 textarea focus（iOS 有时 focusin 延迟）
    body.addEventListener("focus", onFocusIn, true);
    window.visualViewport?.addEventListener("resize", pinToVisualViewport);
    window.visualViewport?.addEventListener("scroll", pinToVisualViewport);
    window.addEventListener("resize", pinToVisualViewport);
    window.addEventListener("orientationchange", scheduleAdjust);

    return () => {
      clearFocusTimers();
      body.removeEventListener("focusin", onFocusIn);
      body.removeEventListener("focusout", onFocusOut);
      body.removeEventListener("focus", onFocusIn, true);
      window.visualViewport?.removeEventListener("resize", pinToVisualViewport);
      window.visualViewport?.removeEventListener("scroll", pinToVisualViewport);
      window.removeEventListener("resize", pinToVisualViewport);
      window.removeEventListener("orientationchange", scheduleAdjust);
      resetViewportPin();
    };
  }, [open]);

  if (!open) return null;

  const finish = () => (onDone ?? onClose)();
  const placed = footerMode ? "bottom" : from;

  return createPortal(
    <div
      ref={backdropRef}
      className={`sheet-backdrop ${placed === "bottom" ? "from-bottom" : "from-top"}`}
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={sheetRef}
        className={`bottom-sheet ${placed === "bottom" ? "sheet-bottom" : "sheet-top"}`}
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
              <button type="button" className="sheet-done" onClick={finish}>
                {statusLabel}
              </button>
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
      </div>
    </div>,
    getSheetPortalRoot(),
  );
}
