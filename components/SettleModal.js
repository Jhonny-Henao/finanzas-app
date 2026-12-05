"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import {
  buildSettlement,
  formatInput,
  money,
  parseInput,
} from "../lib/investments";

/*
 * Abonar a la deuda entre los dos.
 *
 * Si le debes a tu pareja, abonas lo que le pagas. Si ella/él te debe,
 * registras lo que te pagó. Se puede abonar de a poquitos.
 *
 * Props: item, calc, partnerName, accounts, onClose, onSave(built)
 */
export default function SettleModal({
  item,
  calc,
  partnerName,
  accounts = [],
  onClose,
  onSave,
}) {
  // Por defecto: quien debe es quien paga
  const [paidBy, setPaidBy] = useState(calc.net > 0 ? "partner" : "me");
  const [amount, setAmount] = useState("");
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

  const debt = Math.abs(calc.net);

  // Lo que se puede abonar en la dirección elegida
  const owedInThisWay =
    (paidBy === "me" && calc.net < 0) || (paidBy === "partner" && calc.net > 0)
      ? debt
      : 0;

  const value = parseInput(amount);
  const tooMuch = value > owedInThisWay;
  const canSave = value > 0 && !tooMuch;

  function handleSubmit(e) {
    e.preventDefault();

    if (!canSave) {
      amountRef.current?.focus();
      return;
    }

    onSave(
      buildSettlement({
        amount: value,
        paidBy,
        note,
        itemName: item.name,
        accountId: paidBy === "me" ? accountId : "",
      })
    );

    onClose();
  }

  const OPTIONS = [
    { id: "me", label: `Le pagué a ${partnerName}` },
    { id: "partner", label: `${partnerName} me pagó` },
  ];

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
              Abonar a la deuda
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
            <span className="text-slate-400">
              {calc.net > 0
                ? `${partnerName} te debe`
                : calc.net < 0
                ? `Le debes a ${partnerName}`
                : "Deuda actual"}
            </span>

            <span className="font-black text-slate-800">{money(debt)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setPaidBy(option.id)}
                className={`rounded-2xl border px-2 py-3 text-xs font-bold transition ${
                  paidBy === option.id
                    ? "chip-active"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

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
                disabled={owedInThisWay === 0}
                onClick={() => setAmount(formatInput(owedInThisWay))}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Pagar toda la deuda
              </button>

              {value > 0 && tooMuch && (
                <p className="text-xs font-bold text-red-500">
                  {owedInThisWay === 0
                    ? "Por ese lado no hay deuda"
                    : `Máximo ${money(owedInThisWay)}`}
                </p>
              )}
            </div>
          </div>

          {value > 0 && !tooMuch && (
            <p className="text-xs text-slate-400">
              Quedaría debiendo {money(owedInThisWay - value)}
            </p>
          )}

          {paidBy === "me" && accounts.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-500">
                Descontar de una cuenta (opcional)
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
            placeholder="Nota (opcional): transferencia, efectivo..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
          />
        </div>

        <div className="shrink-0 border-t border-slate-100 px-6 pb-6 pt-4">
          <button
            type="submit"
            disabled={!canSave}
            className="btn-accent w-full rounded-2xl py-4 font-bold shadow-lg transition"
          >
            Guardar abono
          </button>
        </div>
      </form>
    </div>
  );
}
