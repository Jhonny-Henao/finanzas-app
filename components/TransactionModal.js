"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X, Plus, Trash2, TrendingDown, PiggyBank } from "lucide-react";

import { formatMoney, parseMoney } from "../lib/format";

import {
  EXPENSE_CATEGORIES,
  SAVING_CATEGORY,
  CATEGORY_ICONS,
} from "../lib/categories";

/*
 * Modal para registrar VARIOS movimientos a la vez.
 *
 * Flujo:
 *  1. Escribes valor (+ categoría) y tocas "Agregar a la lista" (o Enter).
 *  2. El formulario se limpia y queda listo para el siguiente.
 *  3. Cuando termines, "Guardar todo" los guarda de una sola vez.
 *
 * Props:
 *  - account:   cuenta actual (para mostrar cuánto quedaría disponible)
 *  - onClose:   cerrar el modal
 *  - onAddMany: recibe un array de movimientos
 */

export default function TransactionModal({ account, onClose, onAddMany }) {
  const [type, setType] = useState("expense");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].name);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [queue, setQueue] = useState([]);

  const amountRef = useRef(null);

  // Bloquear scroll del fondo + cerrar con Escape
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

  const currentBalance = useMemo(() => {
    const used = (account.transactions || []).reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    return Number(account.income || 0) - used;
  }, [account]);

  const queueTotal = queue.reduce((total, item) => total + item.amount, 0);
  const pendingAmount = parseMoney(amount) || 0;
  const balanceAfter = currentBalance - queueTotal - pendingAmount;

  function buildItem() {
    const value = parseMoney(amount);

    if (!value || value <= 0) {
      return null;
    }

    return {
      id: crypto.randomUUID(),
      type,
      category: type === "saving" ? SAVING_CATEGORY.name : category,
      description: description.trim(),
      amount: value,
      date: new Date().toLocaleDateString("es-CO"),
      createdAt: new Date().toISOString(),
    };
  }

  function addToQueue(e) {
    e?.preventDefault();

    const item = buildItem();

    if (!item) {
      amountRef.current?.focus();
      return;
    }

    setQueue((list) => [item, ...list]);
    setAmount("");
    setDescription("");

    // Listo para el siguiente
    amountRef.current?.focus();
  }

  function removeFromQueue(id) {
    setQueue((list) => list.filter((item) => item.id !== id));
  }

  function saveAll() {
    // Si dejaste uno escrito sin "agregar", también se guarda
    const pending = buildItem();
    const all = pending ? [pending, ...queue] : queue;

    if (all.length === 0) {
      return;
    }

    onAddMany(all);
    onClose();
  }

  const totalToSave = queue.length + (pendingAmount > 0 ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between px-6 pb-3 pt-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Agregar movimientos
            </h2>
            <p className="text-sm text-slate-400">
              Añade varios y guarda todo junto.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 transition hover:bg-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        {/* Contenido con scroll */}
        <div className="flex-1 overflow-y-auto px-6 pb-4">
          <form onSubmit={addToQueue} className="space-y-4">
            {/* Gasto / Ahorro */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setType("expense")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                  type === "expense"
                    ? "btn-accent shadow"
                    : "text-slate-500"
                }`}
              >
                <TrendingDown size={16} />
                Gasto
              </button>

              <button
                type="button"
                onClick={() => setType("saving")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                  type === "saving"
                    ? "btn-accent shadow"
                    : "text-slate-500"
                }`}
              >
                <PiggyBank size={16} />
                Ahorro
              </button>
            </div>

            {/* Categorías */}
            {type === "expense" && (
              <div className="grid grid-cols-4 gap-2">
                {EXPENSE_CATEGORIES.map((item) => (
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
            )}

            {/* Valor */}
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
                onChange={(e) => setAmount(formatMoney(e.target.value))}
                placeholder="0"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-10 pr-4 text-2xl font-black outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
              />
            </div>

            {/* Descripción */}
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                category === "Otros" && type === "expense"
                  ? "¿En qué gastaste? (opcional)"
                  : "Nota (opcional)"
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
            />

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              <Plus size={18} />
              Agregar a la lista
            </button>
          </form>

          {/* Lista pendiente */}
          {queue.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Por guardar ({queue.length})
                </p>

                <p className="text-sm font-black text-slate-700">
                  ${queueTotal.toLocaleString("es-CO")}
                </p>
              </div>

              <div className="space-y-1">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg">
                      {CATEGORY_ICONS[item.category] || "💸"}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {item.category}
                      </p>

                      {item.description && (
                        <p className="truncate text-xs text-slate-400">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <p className="text-sm font-black text-slate-700">
                      ${item.amount.toLocaleString("es-CO")}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeFromQueue(item.id)}
                      aria-label="Quitar"
                      className="rounded-xl p-2 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer fijo */}
        <div className="shrink-0 space-y-3 border-t border-slate-100 px-6 pb-6 pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Quedaría disponible</span>

            <span
              className={`font-black ${
                balanceAfter < 0 ? "text-red-500" : "text-slate-800"
              }`}
            >
              ${balanceAfter.toLocaleString("es-CO")}
            </span>
          </div>

          <button
            onClick={saveAll}
            disabled={totalToSave === 0}
            className="btn-accent w-full rounded-2xl py-4 font-bold shadow-lg transition"
          >
            {totalToSave === 0
              ? "Guardar"
              : `Guardar ${totalToSave} ${
                  totalToSave === 1 ? "movimiento" : "movimientos"
                }`}
          </button>
        </div>
      </div>
    </div>
  );
}