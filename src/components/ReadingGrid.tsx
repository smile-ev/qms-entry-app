import { circledIndex, readingOutOfSpec } from "../utils/spec";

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
  return (
    <div className="reading-grid">
      {readings.map((val, i) => {
        const out = requirement ? readingOutOfSpec(requirement, val) : null;
        return (
          <div key={i} className={`reading-slot compact ${out ? "is-out" : ""}`}>
            <div className="reading-label">
              {labelPrefix}
              {readings.length > 1 ? circledIndex(i) : ""}
              {out ? <span className="reading-out-tip">超差</span> : null}
            </div>
            <input
              value={val}
              onChange={(e) => onChange(i, e.target.value)}
              placeholder="实测"
              inputMode="decimal"
            />
          </div>
        );
      })}
    </div>
  );
}
