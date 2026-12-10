export function SaveBar({
  onSave,
  label = "保存单据",
  progress,
  disabled = false,
}: {
  onSave: () => void;
  label?: string;
  /** 未完成时显示在按钮文案后，如 0/17 */
  progress?: string;
  disabled?: boolean;
}) {
  const text = disabled && progress ? `${label}（${progress}）` : label;
  return (
    <div className="sticky-cta">
      <button type="button" className="btn primary block" disabled={disabled} onClick={onSave}>
        {text}
      </button>
    </div>
  );
}
