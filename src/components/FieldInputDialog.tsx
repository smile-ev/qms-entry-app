import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

function getPortalRoot() {
  const id = "sheet-portal-root";
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    document.documentElement.appendChild(el);
  }
  return el;
}

/** iOS：须在用户手势里先 focus 一个控件，后续异步弹窗才能唤出键盘 */
let primedInput: HTMLInputElement | null = null;

export function primeImeFocus(inputMode: HTMLAttributes<HTMLInputElement>["inputMode"] = "text") {
  releasePrime();
  const el = document.createElement("input");
  el.type = "text";
  if (inputMode) el.setAttribute("inputmode", String(inputMode));
  el.setAttribute("autocomplete", "off");
  el.setAttribute("autocorrect", "off");
  el.setAttribute("spellcheck", "false");
  el.value = "";
  el.style.cssText =
    "position:fixed;left:0;top:0;opacity:0.01;height:1px;width:1px;font-size:16px;border:0;padding:0;margin:0;z-index:2147483647;";
  document.body.appendChild(el);
  el.focus();
  primedInput = el;
}

function releasePrime() {
  if (!primedInput) return;
  try {
    primedInput.blur();
  } catch {
    /* ignore */
  }
  primedInput.remove();
  primedInput = null;
}

function focusField(el: HTMLInputElement | HTMLTextAreaElement) {
  el.focus({ preventScroll: true });
  // 光标放到末尾，不全选
  try {
    const len = el.value.length;
    el.setSelectionRange(len, len);
  } catch {
    /* ignore */
  }
}

/**
 * 顶级输入窗：点字段后弹出，钉在 visualViewport 内，避免被键盘挡住。
 */
export function FieldInputDialog({
  open,
  title,
  value,
  placeholder,
  inputMode = "text",
  multiline = false,
  rows = 4,
  doneLabel = "完成",
  onChange,
  onClose,
}: {
  open: boolean;
  title: string;
  value: string;
  placeholder?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  multiline?: boolean;
  rows?: number;
  doneLabel?: string;
  onChange: (value: string) => void;
  onClose: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(value);

  useLayoutEffect(() => {
    if (!open) return;
    setDraft(value);

    const run = () => {
      const el = fieldRef.current;
      if (!el) return;
      focusField(el);
    };

    run();
    const raf = requestAnimationFrame(run);
    const t1 = window.setTimeout(() => {
      run();
      releasePrime();
    }, 30);
    const t2 = window.setTimeout(run, 100);
    const t3 = window.setTimeout(run, 280);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      releasePrime();
    };
  }, [open, value, multiline]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const box = boxRef.current;
    if (!box) return;

    const pin = () => {
      const vv = window.visualViewport;
      const visibleTop = vv?.offsetTop ?? 0;
      const visibleH = vv?.height ?? window.innerHeight;
      const h = box.offsetHeight;
      const top = visibleTop + Math.max(12, Math.min((visibleH - h) / 2, visibleH * 0.28));
      box.style.top = `${Math.round(top)}px`;
      box.style.maxHeight = `${Math.max(160, Math.round(visibleH - 24))}px`;
    };

    pin();
    window.visualViewport?.addEventListener("resize", pin);
    window.visualViewport?.addEventListener("scroll", pin);
    window.addEventListener("resize", pin);
    return () => {
      window.visualViewport?.removeEventListener("resize", pin);
      window.visualViewport?.removeEventListener("scroll", pin);
      window.removeEventListener("resize", pin);
    };
  }, [open, draft, multiline]);

  if (!open) return null;

  const commit = () => {
    onChange(draft);
    onClose();
  };

  return createPortal(
    <div className="field-input-backdrop" onClick={onClose} role="presentation">
      <div
        ref={boxRef}
        className="field-input-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="field-input-title">{title}</div>
        {multiline ? (
          <textarea
            ref={fieldRef as RefObject<HTMLTextAreaElement>}
            rows={rows}
            autoFocus
            placeholder={placeholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        ) : (
          <input
            ref={fieldRef as RefObject<HTMLInputElement>}
            type="text"
            inputMode={inputMode}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={placeholder}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
            }}
          />
        )}
        <button type="button" className="btn primary block" onClick={commit}>
          {doneLabel}
        </button>
      </div>
    </div>,
    getPortalRoot(),
  );
}

/** 展示态字段：点击后弹出 FieldInputDialog */
export function TapField({
  label,
  value,
  placeholder = "点击填写",
  inputMode = "text",
  multiline = false,
  rows,
  display,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  multiline?: boolean;
  rows?: number;
  display?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const shown = (display ?? value).trim();
  return (
    <>
      <button
        type="button"
        className={`tap-field ${shown ? "" : "is-empty"}`}
        onClick={() => {
          primeImeFocus(inputMode);
          setOpen(true);
        }}
      >
        {shown || placeholder}
      </button>
      <FieldInputDialog
        open={open}
        title={label}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        multiline={multiline}
        rows={rows}
        onChange={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
