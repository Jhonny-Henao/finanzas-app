"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

import {
  DEFAULT_PERCENT,
  INVESTMENT_CATEGORIES,
  buildPayments,
  clampPercent,
  formatInput,
  money,
  parseInput,
} from "../lib/investments";

const PAY_MODES = [
  { id: "split", label: "Ya está pago", hint: "Cada uno puso su parte" },
  { id: "me", label: "Lo pagué yo", hint: "Yo puse todo" },
  { id: "partner", label: "Lo pagó mi pareja", hint: "Ella/él puso todo" },
  { id: "none", label: "Aún sin pagar", hint: "Voy a ir abonando" },
];

/*
 * Crear o editar una inversión.
 *
 * Props:
 *  - initial:     si viene, es modo edición
 *  - partnerName: nombre de tu pareja
 *  - accounts:    cuentas/quincenas (para descontar tu parte, opcional)
 *  - onClose
 *  - onSave({ item, built })  built = pagos iniciales (o null)
 */
export default function InvestmentModal({
  initial,
  partnerName,
  accounts = [],
  onClose,
  onSave,
}) {
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name || "");
  const [category, setCategory] = useState(
    initial?.category || INVESTMENT_CATEGORIES[0].name
  );
  const [total, setTotal] = useState(
    initial ? formatInput(initial.total) : ""
  );
  const [percent, setPercent] = useState(
    initial?.myPercent ?? DEFAULT_PERCENT
  );
  const [customPercent, setCustomPercent] = useState(
    initial ? initial.myPercent !== DEFAULT_PERCENT : false
  );
  const [note, setNote] = useState(initial?.note || "");
  const [mode, setMode] = useState("split");
  const [accountId, setAccountId] = useState("");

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

  const totalValue = parseInput(total);
  const safePercent = clampPercent(percent);

  const preview = useMemo(() => {
    const mine = Math.round((totalValue * safePercent) / 100);

    return { mine, partner: totalValue - mine };
  }, [totalValue, safePercent]);

  const canLinkAccount = !isEdit && (mode === "split" || mode === "me");

  function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim() || totalValue <= 0) {
      return;
    }

    const item = {
      id: initial?.id || crypto.randomUUID(),
      name: name.trim(),
      category,
      note: note.trim(),
      total: totalValue,
      myPercent: safePercent,
      date: initial?.date || new Date().toLocaleDateString("es-CO"),
      createdAt: initial?.createdAt || new Date().toISOString(),
      payments: initial?.payments || [],
    };

    let built = null;

    if (!isEdit && mode !== "none") {
      built = buildPayments({
        amount: totalValue,
        mode,
        myPercent: safePercent,
        itemName: item.name,
        accountId: canLinkAccount ? accountId : "",
      });

      item.payments = built.payments;
    }

    onSave({ item, built });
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
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {isEdit ? "Editar inversión" : "Nueva inversión"}
            </h2>

            <p className="text-sm text-slate-400">
              Algo que compran juntos.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 transition hover:bg-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 pb-4">
          {/* Nombre */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              ¿Qué compraron?
            </label>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Closet de la habitación"
              autoFocus
              required
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
            />
          </div>

          {/* Categoría */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Categoría
            </label>

            <div className="grid grid-cols-3 gap-2">
              {INVESTMENT_CATEGORIES.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setCategory(item.name)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 transition ${
                    category === item.name
                      ? "chip-active"
                      : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>

                  <span className="w-full truncate text-center text-[11px] font-bold">
                    {item.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Valor total */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Valor total
            </label>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                $
              </span>

              <input
                type="text"
                inputMode="numeric"
                value={total}
                onChange={(e) => setTotal(formatInput(e.target.value))}
                placeholder="0"
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-10 pr-4 text-2xl font-black outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
              />
            </div>
          </div>

          {/* Reparto */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              ¿Cómo lo dividen?
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setCustomPercent(false);
                  setPercent(DEFAULT_PERCENT);
                }}
                className={`rounded-2xl border py-3 text-sm font-bold transition ${
                  !customPercent
                    ? "chip-active"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                Mitad y mitad (50/50)
              </button>

              <button
                type="button"
                onClick={() => setCustomPercent(true)}
                className={`rounded-2xl border py-3 text-sm font-bold transition ${
                  customPercent
                    ? "chip-active"
                    : "border-slate-200 bg-white text-slate-500"
                }`}
              >
                Otro porcentaje
              </button>
            </div>

            {customPercent && (
              <div className="mt-3 flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={99}
                  inputMode="numeric"
                  value={percent}
                  onChange={(e) => setPercent(e.target.value)}
                  className="w-24 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-black outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
                />

                <p className="text-sm text-slate-400">
                  % me toca a mí · {100 - safePercent}% a {partnerName}
                </p>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-violet-50 p-3">
                <p className="text-[11px] text-slate-400">Tu parte</p>

                <p className="text-lg font-black text-violet-600">
                  {money(preview.mine)}
                </p>
              </div>

              <div className="rounded-2xl bg-emerald-50 p-3">
                <p className="truncate text-[11px] text-slate-400">
                  Parte de {partnerName}
                </p>

                <p className="text-lg font-black text-emerald-600">
                  {money(preview.partner)}
                </p>
              </div>
            </div>
          </div>

          {/* Estado de pago (solo al crear) */}
          {!isEdit && (
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                ¿Ya lo pagaron?
              </label>

              <div className="grid grid-cols-2 gap-2">
                {PAY_MODES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={`rounded-2xl border px-3 py-2.5 text-left transition ${
                      mode === item.id
                        ? "chip-active"
                        : "border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    <p className="text-sm font-bold">{item.label}</p>
                    <p className="text-[11px] opacity-70">{item.hint}</p>
                  </button>
                ))}
              </div>

              {canLinkAccount && accounts.length > 0 && (
                <div className="mt-3">
                  <label className="mb-1.5 block text-xs font-bold text-slate-500">
                    Descontar mi parte de una cuenta (opcional)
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
            </div>
          )}

          {/* Nota */}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota (opcional): tienda, garantía, cuotas..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
          />
        </div>

        <div className="shrink-0 border-t border-slate-100 px-6 pb-6 pt-4">
          <button
            type="submit"
            disabled={!name.trim() || totalValue <= 0}
            className="btn-accent w-full rounded-2xl py-4 font-bold shadow-lg transition"
          >
            {isEdit ? "Guardar cambios" : "Crear inversión"}
          </button>
        </div>
      </form>
    </div>
  );
}
