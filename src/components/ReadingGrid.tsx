import { useState } from "react";
import { circledIndex, readingOutOfSpec } from "../utils/spec";
import { FieldInputDialog, primeImeFocus } from "./FieldInputDialog";

export function ReadingGrid({
  labelPrefix,
  readings,
  onChange,
  requirement,
}: {
  labelPrefix: string;
  readings: string[];
  onChange: (idx: number, value: string) => void;
  requirement?: string;
}) {
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const active = editIdx != null ? readings[editIdx] : "";
  const activeLabel =
    editIdx == null
      ? labelPrefix
      : `${labelPrefix}${readings.length > 1 ? circledIndex(editIdx) : ""}`;

  return (
    <div className="reading-grid">
      {readings.map((val, i) => {
        const out = requirement ? readingOutOfSpec(requirement, val) : null;
        const shown = val.trim();
        return (
          <div key={i} className={`reading-slot compact ${out ? "is-out" : ""}`}>
            <div className="reading-label">
              {labelPrefix}
              {readings.length > 1 ? circledIndex(i) : ""}
              {out ? <span className="reading-out-tip">超差</span> : null}
            </div>
            <button
              type="button"
              className={`tap-field reading-tap ${shown ? "" : "is-empty"}`}
              onClick={() => {
                primeImeFocus("decimal");
                setEditIdx(i);
              }}
            >
              {shown || "点击填写"}
            </button>
          </div>
        );
      })}
      <FieldInputDialog
        open={editIdx != null}
        title={activeLabel}
        value={active}
        placeholder="实测数值"
        inputMode="decimal"
        onChange={(v) => {
          if (editIdx != null) onChange(editIdx, v);
        }}
        onClose={() => setEditIdx(null)}
      />
    </div>
  );
}
