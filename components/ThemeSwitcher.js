"use client";

import { useEffect, useState } from "react";
import { Palette, Sun, Moon, Monitor, Contrast, Check, X } from "lucide-react";

const MODES = [
  { id: "light", label: "Claro", icon: Sun },
  { id: "dark", label: "Oscuro", icon: Moon },
  { id: "amoled", label: "Negro", icon: Contrast },
  { id: "system", label: "Sistema", icon: Monitor },
];

const ACCENTS = [
  { id: "slate", label: "Grafito", color: "#475569" },
  { id: "violet", label: "Violeta", color: "#7c3aed" },
  { id: "emerald", label: "Esmeralda", color: "#059669" },
  { id: "blue", label: "Azul", color: "#2563eb" },
  { id: "rose", label: "Rosa", color: "#e11d48" },
  { id: "amber", label: "Ámbar", color: "#d97706" },
];

const MODE_KEY = "mf-mode";
const ACCENT_KEY = "mf-accent";

function applyTheme(mode, accent) {
  const root = document.documentElement;

  const resolved =
    mode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : mode;

  root.dataset.theme = resolved;
  root.dataset.accent = accent;
  root.style.colorScheme = resolved === "light" ? "light" : "dark";
}

export default function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("system");
  const [accent, setAccent] = useState("slate");
  const [ready, setReady] = useState(false);

  // Leer preferencias guardadas
  useEffect(() => {
    try {
      setMode(localStorage.getItem(MODE_KEY) || "system");
      setAccent(localStorage.getItem(ACCENT_KEY) || "slate");
    } catch {}
    setReady(true);
  }, []);

  // Aplicar + guardar cada vez que cambien
  useEffect(() => {
    if (!ready) return;

    applyTheme(mode, accent);

    try {
      localStorage.setItem(MODE_KEY, mode);
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {}
  }, [mode, accent, ready]);

  // Si el modo es "Sistema", reaccionar al cambio del celular/PC
  useEffect(() => {
    if (mode !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("system", accent);

    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [mode, accent]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Cambiar tema"
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-100 transition hover:scale-105 sm:h-auto sm:w-auto sm:px-4 sm:py-3"
      >
        <Palette size={19} />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-start sm:justify-end sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-2xl sm:mt-16 sm:rounded-3xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Apariencia
                </h2>
                <p className="text-sm text-slate-400">
                  Se guarda en este dispositivo.
                </p>
              </div>

              <button
                onClick={() => setOpen(false)}
                className="rounded-xl bg-slate-100 p-2 transition hover:bg-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modo */}
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              Modo
            </p>

            <div className="mb-6 grid grid-cols-4 gap-2">
              {MODES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setMode(id)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-bold transition ${
                    mode === id
                      ? "chip-active"
                      : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  <Icon size={20} />
                  {label}
                </button>
              ))}
            </div>

            {/* Color */}
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              Color
            </p>

            <div className="grid grid-cols-6 gap-2">
              {ACCENTS.map(({ id, label, color }) => (
                <button
                  key={id}
                  onClick={() => setAccent(id)}
                  aria-label={label}
                  title={label}
                  className="flex aspect-square items-center justify-center rounded-full ring-offset-2 transition hover:scale-110"
                  style={{
                    backgroundColor: color,
                    boxShadow:
                      accent === id
                        ? `0 0 0 3px var(--surface), 0 0 0 5px ${color}`
                        : "none",
                  }}
                >
                  {accent === id && (
                    <Check size={16} className="text-white" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}