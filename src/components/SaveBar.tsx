export function SaveBar({
  onSave,
  label = "保存单据",
  hint,
  disabled = false,
}: {
  onSave: () => void;
  label?: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <div className="sticky-cta">
      {hint ? (
        <div className={`save-hint${disabled ? " is-blocked" : ""}`} role="status">
          {hint}
        </div>
      ) : null}
      <button type="button" className="btn primary block" disabled={disabled} onClick={onSave}>
        {label}
      </button>
    </div>
  );
}
