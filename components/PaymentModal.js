"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import {
  buildPayments,
  formatInput,
  money,
  parseInput,
} from "../lib/investments";

/*
 * Registrar un pago / abono de una inversión.
 *
 * Props:
 *  - item, calc:  la inversión y sus cálculos (calcInvestment)
 *  - partnerName
 *  - accounts:    para descontar tu parte de una cuenta (opcional)
 *  - onClose
 *  - onSave(built)
 */
export default function PaymentModal({
  item,
  calc,
  partnerName,
  accounts = [],
  onClose,
  onSave,
}) {
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("split");
  const [note, setNote] = useState("");
  const [accountId, setAccountId] = useState("");

  const amountRef = useRef(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const value = parseInput(amount);
  const tooMuch = value > calc.remaining;
  const canSave = value > 0 && !tooMuch;

  const myPart =
    mode === "split"
      ? Math.round((value * calc.percent) / 100)
      : mode === "me"
      ? value
      : 0;

  const MODES = [
    { id: "split", label: "Cada uno su parte" },
    { id: "me", label: "Pagué yo" },
    { id: "partner", label: `Pagó ${partnerName}` },
  ];

  function handleSubmit(e) {
    e.preventDefault();

    if (!canSave) {
      amountRef.current?.focus();
      return;
    }

    onSave(
      buildPayments({
        amount: value,
        mode,
        myPercent: calc.percent,
        note,
        itemName: item.name,
        accountId: myPart > 0 ? accountId : "",
      })
    );

    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between px-6 pb-3 pt-6">
          <div className="min-w-0">
            <h2 className="text-xl font-black text-slate-900">
              Registrar pago
            </h2>

            <p className="truncate text-sm text-slate-400">{item.name}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 transition hover:bg-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-400">Falta por pagar</span>

            <span className="font-black text-slate-800">
              {money(calc.remaining)}
            </span>
          </div>

          {/* Valor */}
          <div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                $
              </span>

              <input
                ref={amountRef}
                type="text"
                inputMode="numeric"
                autoFocus
                value={amount}
                onChange={(e) => setAmount(formatInput(e.target.value))}
                placeholder="0"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-10 pr-4 text-2xl font-black outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
              />
            </div>

            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setAmount(formatInput(calc.remaining))}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500 transition hover:bg-slate-50"
              >
                Pagar todo lo que falta
              </button>

              {tooMuch && (
                <p className="text-xs font-bold text-red-500">
                  Es más de lo que falta
                </p>
              )}
            </div>
          </div>

          {/* Quién pagó */}
          <div>
            <p className="mb-2 text-sm font-bold text-slate-700">
              ¿Quién lo pagó?
            </p>

            <div className="grid grid-cols-3 gap-2">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`rounded-2xl border px-2 py-3 text-xs font-bold transition ${
                    mode === item.id
                      ? "chip-active"
                      : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {mode === "split" && value > 0 && (
              <p className="mt-2 text-xs text-slate-400">
                Tú {money(myPart)} · {partnerName} {money(value - myPart)}
              </p>
            )}
          </div>

          {myPart > 0 && accounts.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-500">
                Descontar {money(myPart)} de una cuenta (opcional)
              </label>

              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
              >
                <option value="">No descontar</option>

                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota (opcional): cuota 2, anticipo..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
          />
        </div>

        <div className="shrink-0 border-t border-slate-100 px-6 pb-6 pt-4">
          <button
            type="submit"
            disabled={!canSave}
            className="btn-accent w-full rounded-2xl py-4 font-bold shadow-lg transition"
          >
            Guardar pago
          </button>
        </div>
      </form>
    </div>
  );
}
