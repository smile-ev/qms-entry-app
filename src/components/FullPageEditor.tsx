import type { ReactNode } from "react";

/**
 * 全屏编辑页：不用 fixed 弹层，交给页面自然滚动，避免 iOS 键盘遮挡。
 */
export function FullPageEditor({
  title,
  progress,
  doneLabel = "完成",
  onCancel,
  onDone,
  children,
}: {
  title: string;
  /** 如 3 / 12，显示在标题旁 */
  progress?: string;
  doneLabel?: string;
  onCancel: () => void;
  onDone: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <header className="mobile-top doc-mini">
        <div className="doc-mini-bar fullpage-editor-bar">
          <button type="button" className="btn ghost sm" onClick={onCancel}>
            ← 取消
          </button>
          <div className="doc-mini-title">
            {title}
            {progress ? <span className="fullpage-editor-progress">{progress}</span> : null}
          </div>
          <button type="button" className="sheet-done fullpage-editor-done" onClick={onDone}>
            {doneLabel}
          </button>
        </div>
      </header>
      <main className="mobile-body tight-body fullpage-editor-body">{children}</main>
    </>
  );
}
