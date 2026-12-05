"use client";

import { Wallet, HeartHandshake } from "lucide-react";

const TABS = [
  { id: "accounts", label: "Cuentas", icon: Wallet },
  { id: "investments", label: "Inversiones", icon: HeartHandshake },
];

/*
 * Selector para moverse entre los módulos:
 *   Cuentas (quincenas) ↔ Inversiones (compras en pareja)
 */
export default function ModuleTabs({ view, onChange }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 sm:inline-grid sm:min-w-72">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            view === id ? "btn-accent shadow" : "text-slate-500"
          }`}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  );
}
