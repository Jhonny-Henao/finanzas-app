"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Trash2 } from "lucide-react";

/*
 * Confirmación de borrado "mantén para eliminar".
 *
 * Uso (reemplaza a window.confirm):
 *
 *   const confirm = useConfirm();
 *   const ok = await confirm({
 *     title: "Eliminar cuenta",
 *     message: "Se borran también sus movimientos.",
 *     detail: "Quincena 1 · $1.200.000",   // opcional
 *   });
 *   if (!ok) return;
 *
 * Hay que mantener presionado el botón (o Enter / Espacio) ~0,7 s.
 * Si sueltas antes, se cancela solo. Imposible borrar por accidente.
 */

const ConfirmContext = createContext(null);

export function useConfirm() {
  const ctx = useContext(ConfirmContext);

  if (!ctx) {
    throw new Error("useConfirm debe usarse dentro de <ConfirmProvider>");
  }

  return ctx;
}

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      setDialog({ options, resolve });
    });
  }, []);

  const finish = useCallback(
    (result) => {
      if (!dialog) return;
      dialog.resolve(result);
      setDialog(null);
    },
    [dialog]
  );

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && <ConfirmDialog {...dialog.options} onFinish={finish} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({
  title = "¿Eliminar?",
  message,
  detail,
  confirmLabel = "Mantén para eliminar",
  holdMs = 700,
  onFinish,
}) {
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);

  const timer = useRef(null);
  const cancelRef = useRef(null);

  const startHold = useCallback(() => {
    if (done || timer.current) return;

    setHolding(true);

    timer.current = setTimeout(() => {
      timer.current = null;
      setDone(true);
      setTimeout(() => onFinish(true), 260);
    }, holdMs);
  }, [done, holdMs, onFinish]);

  const stopHold = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    cancelRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") onFinish(false);
    };

    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer.current);
    };
  }, [onFinish]);

  return (
    <div
      className="cd-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !done) onFinish(false);
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className={`cd-card ${done ? "is-done" : ""}`}
      >
        <div className={`cd-icon ${holding ? "is-holding" : ""}`}>
          <Trash2 size={20} strokeWidth={2.2} />
        </div>

        <h3 className="cd-title">{title}</h3>

        {message && <p className="cd-message">{message}</p>}

        {detail && <div className="cd-chip">{detail}</div>}

        <button
          type="button"
          className={`cd-hold ${holding ? "is-holding" : ""}`}
          style={{ "--hold": `${holdMs}ms` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            startHold();
          }}
          onPointerUp={stopHold}
          onPointerCancel={stopHold}
          onPointerLeave={stopHold}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
              e.preventDefault();
              startHold();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === "Enter" || e.key === " ") stopHold();
          }}
          onBlur={stopHold}
        >
          <span className="cd-fill" />
          <span className="cd-label">
            {done ? "Eliminado" : holding ? "Sigue presionando…" : confirmLabel}
          </span>
        </button>

        <button
          ref={cancelRef}
          type="button"
          className="cd-cancel"
          onClick={() => onFinish(false)}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
