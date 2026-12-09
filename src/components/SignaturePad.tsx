import { useEffect, useRef, useState } from "react";

export function SignaturePad({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (dataUrl: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    if (!open) return;
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = c.getBoundingClientRect();
    c.width = Math.floor(rect.width * dpr);
    c.height = Math.floor(rect.height * dpr);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.strokeStyle = "#1a2744";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setHasInk(false);
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    setHasInk(true);
  };

  const onPointerUp = () => {
    drawing.current = false;
  };

  const clear = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const r = c.getBoundingClientRect();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, r.width, r.height);
    ctx.strokeStyle = "#1a2744";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setHasInk(false);
  };

  const confirm = () => {
    const c = canvasRef.current;
    if (!c || !hasInk) return;
    onConfirm(c.toDataURL("image/png"));
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="bottom-sheet sign-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="手写签名"
      >
        <div className="sheet-handle" />
        <div className="row between sheet-head">
          <div className="sheet-title">手写签名</div>
          <button type="button" className="btn ghost sm" onClick={onClose}>
            取消
          </button>
        </div>
        <div className="sign-pad-wrap">
          <canvas
            ref={canvasRef}
            className="sign-canvas"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
        <div className="sign-pad-actions">
          <button type="button" className="btn ghost" onClick={clear}>
            重写
          </button>
          <button type="button" className="btn primary" disabled={!hasInk} onClick={confirm}>
            确认签名
          </button>
        </div>
      </div>
    </div>
  );
}

export function SignatureField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (dataUrl: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="field">
      <label>
        电子签名 <span className="req-star">*</span>
      </label>
      <div className="sign-field">
        <button type="button" className="sign-field-main" onClick={() => setOpen(true)}>
          {value ? (
            <img src={value} alt="签名" className="sign-preview" />
          ) : (
            <span className="sign-placeholder">未签名，点击手写</span>
          )}
        </button>
        <button type="button" className="btn primary sm sign-btn" onClick={() => setOpen(true)}>
          签名
        </button>
      </div>
      <div className="field-hint">点击后在底部弹窗中手写签名</div>
      <SignaturePad open={open} onClose={() => setOpen(false)} onConfirm={onChange} />
    </div>
  );
}
