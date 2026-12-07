"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Plus,
  ArrowLeft,
  Trash2,
  Search,
  X,
  Pencil,
  HeartHandshake,
  Receipt,
  Scale,
  Check,
  CircleDollarSign,
  ChevronRight,
} from "lucide-react";

import {
  calcInvestment,
  categoryIcon,
  describeBalance,
  loadInvestments,
  money,
  saveInvestments,
  summarize,
} from "../lib/investments";

import ThemeSwitcher from "./ThemeSwitcher";
import { useConfirm } from "./ConfirmDialog";
import ModuleTabs from "./ModuleTabs";
import InvestmentModal from "./InvestmentModal";
import PaymentModal from "./PaymentModal";
import SettleModal from "./SettleModal";

const STATUS_FILTERS = [
  { id: "all", label: "Todas" },
  { id: "pending", label: "Por pagar" },
  { id: "done", label: "Pagadas" },
];

/*
 * Módulo de inversiones en pareja.
 *
 * Props:
 *  - accounts:         cuentas actuales (para descontar tu parte, opcional)
 *  - onUpdateAccounts: guarda las cuentas modificadas; devuelve true/false
 *  - onChangeView:     cambia entre "accounts" e "investments"
 */
export default function InvestmentsView({
  accounts = [],
  onUpdateAccounts,
  onChangeView,
}) {
  const confirm = useConfirm();
  const [state, setState] = useState({ partnerName: "Mi pareja", items: [] });
  const [loaded, setLoaded] = useState(false);

  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showSettle, setShowSettle] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    setState(loadInvestments());
    setLoaded(true);
  }, []);

  const { partnerName, items } = state;

  const selected = useMemo(
    () => items.find((item) => item.id === selectedId) || null,
    [items, selectedId]
  );

  const summary = useMemo(() => summarize(items), [items]);

  const usedCategories = useMemo(
    () => [...new Set(items.map((item) => item.category))],
    [items]
  );

  const visibleItems = useMemo(() => {
    const text = search.trim().toLowerCase();

    return items.filter((item) => {
      const calc = calcInvestment(item);

      if (status === "pending" && calc.completed) return false;
      if (status === "done" && !calc.completed) return false;
      if (category !== "all" && item.category !== category) return false;

      return !text || item.name.toLowerCase().includes(text);
    });
  }, [items, search, status, category]);

  /* ===================== GUARDAR ===================== */

  function commit(next) {
    if (!saveInvestments(next)) {
      alert(
        "No se pudo guardar. Revisa el almacenamiento de tu navegador."
      );
      return false;
    }

    setState(next);
    return true;
  }

  /** Agrega a la cuenta elegida los gastos "Inversión" de tu parte. */
  function addLinkedTransactions(built) {
    if (!built?.transactions?.length) {
      return true;
    }

    const accountId = built.payments.find((p) => p.accountId)?.accountId;

    if (!accountId || !onUpdateAccounts) {
      return true;
    }

    return onUpdateAccounts(
      accounts.map((account) =>
        account.id !== accountId
          ? account
          : {
              ...account,
              transactions: [
                ...built.transactions,
                ...(account.transactions || []),
              ],
            }
      )
    );
  }

  /** Quita de las cuentas los gastos ligados a estos pagos. */
  function removeLinkedTransactions(payments) {
    const linked = payments.filter((p) => p.accountId && p.transactionId);

    if (linked.length === 0 || !onUpdateAccounts) {
      return true;
    }

    const idsByAccount = new Map();

    linked.forEach((p) => {
      const ids = idsByAccount.get(p.accountId) || new Set();
      ids.add(p.transactionId);
      idsByAccount.set(p.accountId, ids);
    });

    return onUpdateAccounts(
      accounts.map((account) => {
        const ids = idsByAccount.get(account.id);

        return !ids
          ? account
          : {
              ...account,
              transactions: (account.transactions || []).filter(
                (t) => !ids.has(t.id)
              ),
            };
      })
    );
  }

  /* ===================== ACCIONES ===================== */

  function handleCreate({ item, built }) {
    if (!addLinkedTransactions(built)) {
      alert("No se pudo descontar de la cuenta.");
      return;
    }

    commit({ ...state, items: [item, ...items] });
  }

  function handleEdit({ item }) {
    commit({
      ...state,
      items: items.map((current) =>
        current.id === item.id
          ? { ...current, ...item, payments: current.payments }
          : current
      ),
    });
  }

  function handleAddPayments(built) {
    if (!selected) return;

    if (!addLinkedTransactions(built)) {
      alert("No se pudo descontar de la cuenta.");
      return;
    }

    commit({
      ...state,
      items: items.map((item) =>
        item.id !== selected.id
          ? item
          : { ...item, payments: [...built.payments, ...item.payments] }
      ),
    });
  }

  async function handleDeletePayment(paymentId) {
    if (!selected) return;

    const payment = selected.payments.find((p) => p.id === paymentId);

    if (!payment) return;

    const ok = await confirm({
      title: "Eliminar pago",
      message: payment.transactionId
        ? "También se quitará el gasto que se descontó de la cuenta."
        : "Se quita de la lista de pagos.",
      detail: money(payment.amount),
    });

    if (!ok) return;

    if (!removeLinkedTransactions([payment])) {
      alert("No se pudo quitar el gasto de la cuenta.");
      return;
    }

    commit({
      ...state,
      items: items.map((item) =>
        item.id !== selected.id
          ? item
          : {
              ...item,
              payments: item.payments.filter((p) => p.id !== paymentId),
            }
      ),
    });
  }

  async function handleDeleteItem() {
    if (!selected) return;

    const hasLinked = selected.payments.some((p) => p.transactionId);

    const ok = await confirm({
      title: "Eliminar compra",
      message: `Se borran también sus pagos${
        hasLinked ? " y los gastos descontados de tus cuentas" : ""
      }. Esta acción no se puede deshacer.`,
      detail: selected.name,
    });

    if (!ok) return;

    if (!removeLinkedTransactions(selected.payments)) {
      alert("No se pudieron quitar los gastos de la cuenta.");
      return;
    }

    if (commit({ ...state, items: items.filter((i) => i.id !== selected.id) })) {
      setSelectedId(null);
    }
  }

  function renamePartner() {
    const value = window.prompt("¿Cómo se llama tu pareja?", partnerName);

    if (value && value.trim()) {
      commit({ ...state, partnerName: value.trim() });
    }
  }

  const accountName = (id) => accounts.find((a) => a.id === id)?.name;

  /* ===================== CARGA ===================== */

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div
          className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200"
          style={{ borderTopColor: "var(--accent)" }}
        />
      </div>
    );
  }

  /* ===================== DETALLE ===================== */

  if (selected) {
    const calc = calcInvestment(selected);
    const balance = describeBalance(calc.net, partnerName);

    return (
      <>
        <main className="min-h-screen pb-28 sm:pb-10">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            <div className="mb-6 flex items-center justify-between">
              <button
                onClick={() => setSelectedId(null)}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-500 transition hover:bg-white"
              >
                <ArrowLeft size={18} />
                Volver
              </button>

              <ThemeSwitcher />
            </div>

            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-slate-100 text-3xl">
                  {categoryIcon(selected.category)}
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-400">
                    {selected.category} · {selected.date}
                  </p>

                  <h1 className="truncate text-3xl font-black text-slate-900 sm:text-4xl">
                    {selected.name}
                  </h1>

                  {selected.note && (
                    <p className="mt-0.5 text-sm text-slate-400">
                      {selected.note}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditing(selected)}
                  aria-label="Editar"
                  className="rounded-2xl bg-white p-3 text-slate-500 shadow-sm ring-1 ring-slate-100 transition hover:bg-slate-50"
                >
                  <Pencil size={18} />
                </button>

                <button
                  onClick={handleDeleteItem}
                  aria-label="Eliminar"
                  className="rounded-2xl bg-white p-3 text-slate-400 shadow-sm ring-1 ring-slate-100 transition hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 size={18} />
                </button>

                {!calc.completed && (
                  <button
                    onClick={() => setShowPayment(true)}
                    className="btn-accent hidden items-center justify-center gap-2 rounded-2xl px-5 py-3 font-bold shadow-lg transition hover:-translate-y-0.5 sm:flex"
                  >
                    <Plus size={19} />
                    Registrar pago
                  </button>
                )}
              </div>
            </div>

            {/* Progreso */}
            <div className="mb-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-700">
                  {calc.completed ? "¡Pagada completa!" : "Pagado"}
                </span>

                <span className="font-black text-slate-900">
                  {calc.progress}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="progress-fill h-full rounded-full transition-all duration-500"
                  style={{ width: `${calc.progress}%` }}
                />
              </div>

              <div className="mt-3 flex justify-between text-xs text-slate-400">
                <span>{money(calc.paid)} pagado</span>
                <span>{money(calc.remaining)} por pagar</span>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MiniStat title="Valor total" value={money(calc.total)} />
              <MiniStat title="Pagado" value={money(calc.paid)} tone="good" />
              <MiniStat
                title="Por pagar"
                value={money(calc.remaining)}
                tone={calc.remaining > 0 ? "warn" : undefined}
              />
              <MiniStat
                title={`Tu parte (${calc.percent}%)`}
                value={money(calc.myShare)}
              />
            </div>

            {/* Reparto entre los dos */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <PersonCard
                label="Tú"
                percent={calc.percent}
                share={calc.myShare}
                paid={calc.paidByMe}
                remaining={calc.myRemaining}
                kind="me"
              />

              <PersonCard
                label={partnerName}
                percent={calc.partnerPercent}
                share={calc.partnerShare}
                paid={calc.paidByPartner}
                remaining={calc.partnerRemaining}
                kind="partner"
                onRename={renamePartner}
              />
            </div>

            {/* Cuentas claras */}
            <BalanceCard
              balance={balance}
              className="mt-6"
              action={
                balance.tone !== "even" ? (
                  <button
                    onClick={() => setShowSettle(true)}
                    className="btn-accent mt-4 w-full rounded-2xl py-3 text-sm font-bold shadow-lg transition"
                  >
                    {balance.tone === "owe"
                      ? "Abonar a la deuda"
                      : "Registrar abono recibido"}
                  </button>
                ) : null
              }
            />

            {/* Pagos */}
            <div className="mt-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Pagos</h2>

                  <p className="text-sm text-slate-400">
                    Quién puso cuánto y cuándo
                  </p>
                </div>

                <Receipt className="text-slate-300" />
              </div>

              {selected.payments.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 py-12 text-center">
                  <CircleDollarSign
                    size={40}
                    className="mx-auto mb-3 text-slate-300"
                  />

                  <p className="font-bold text-slate-600">
                    Todavía no hay pagos
                  </p>

                  <p className="text-sm text-slate-400">
                    Registra el primer abono cuando lo hagan
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {selected.payments.map((payment) => (
                    <PaymentRow
                      key={payment.id}
                      payment={payment}
                      partnerName={partnerName}
                      accountName={accountName(payment.accountId)}
                      onDelete={handleDeletePayment}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>

        {!calc.completed && (
          <button
            onClick={() => setShowPayment(true)}
            className="btn-accent fixed right-5 z-40 flex h-14 items-center gap-2 rounded-full px-6 font-bold shadow-2xl transition active:scale-95 sm:hidden"
            style={{ bottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
          >
            <Plus size={22} />
            Pago
          </button>
        )}

        {showPayment && (
          <PaymentModal
            item={selected}
            calc={calc}
            partnerName={partnerName}
            accounts={accounts}
            onClose={() => setShowPayment(false)}
            onSave={handleAddPayments}
          />
        )}

        {showSettle && (
          <SettleModal
            item={selected}
            calc={calc}
            partnerName={partnerName}
            accounts={accounts}
            onClose={() => setShowSettle(false)}
            onSave={handleAddPayments}
          />
        )}

        {editing && (
          <InvestmentModal
            initial={editing}
            partnerName={partnerName}
            onClose={() => setEditing(null)}
            onSave={handleEdit}
          />
        )}
      </>
    );
  }

  /* ===================== LISTA ===================== */

  const balance = describeBalance(summary.net, partnerName);
  const paidPercent =
    summary.total > 0 ? Math.round((summary.paid / summary.total) * 100) : 0;

  return (
    <main className="min-h-screen pb-10">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <header className="mb-8 flex items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <div className="btn-accent flex h-9 w-9 items-center justify-center rounded-xl">
                <HeartHandshake size={18} />
              </div>

              <span className="text-sm font-bold text-slate-500">
                Mis Finanzas
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Inversiones en pareja.
            </h1>

            <p className="mt-1 text-slate-400">
              Lo que compran juntos, todo parejo.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ThemeSwitcher />

            <button
              onClick={() => setShowCreate(true)}
              className="btn-accent flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition hover:scale-105 sm:h-auto sm:w-auto sm:px-5 sm:py-3"
            >
              <Plus size={20} />

              <span className="ml-2 hidden font-bold sm:inline">
                Nueva inversión
              </span>
            </button>
          </div>
        </header>

        <ModuleTabs view="investments" onChange={onChangeView} />

        <section className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="hero-card relative overflow-hidden rounded-3xl p-6 shadow-xl">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10" />

            <div className="relative">
              <div className="mb-5 flex items-center justify-between">
                <span className="text-sm opacity-70">Invertido entre los dos</span>

                <HeartHandshake size={22} className="opacity-80" />
              </div>

              <p className="text-4xl font-black">{money(summary.total)}</p>

              <p className="mt-2 text-sm opacity-70">
                {summary.count}{" "}
                {summary.count === 1 ? "compra" : "compras"} · {paidPercent}%
                pagado
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-[11px] opacity-70">Tu parte</p>
                  <p className="text-lg font-black">{money(summary.myShare)}</p>
                </div>

                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="truncate text-[11px] opacity-70">
                    {partnerName}
                  </p>
                  <p className="text-lg font-black">
                    {money(summary.partnerShare)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <BalanceCard
            balance={balance}
            extra={
              summary.count > 0
                ? `Falta por pagar en total: ${money(summary.remaining)}`
                : null
            }
          />
        </section>

        {items.length > 0 && (
          <div className="mb-5 space-y-3">
            <div className="relative w-full sm:w-80">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar inversión..."
                className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-10 text-sm font-medium outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-100"
              />

              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((f) => (
                <Chip
                  key={f.id}
                  active={status === f.id}
                  onClick={() => setStatus(f.id)}
                >
                  {f.label}
                </Chip>
              ))}

              {usedCategories.length > 1 && (
                <span className="mx-1 hidden w-px bg-slate-200 sm:block" />
              )}

              {usedCategories.length > 1 && (
                <>
                  <Chip
                    active={category === "all"}
                    onClick={() => setCategory("all")}
                  >
                    Todo tipo
                  </Chip>

                  {usedCategories.map((name) => (
                    <Chip
                      key={name}
                      active={category === name}
                      onClick={() => setCategory(name)}
                    >
                      {categoryIcon(name)} {name}
                    </Chip>
                  ))}
                </>
              )}
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-3xl">
              🛋️
            </div>

            <h2 className="text-xl font-black text-slate-800">
              Todavía no tienes inversiones
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Registra el closet, la moto, los muebles... lo que compren entre
              los dos. La app divide todo (50/50 por defecto) y te dice quién le
              debe a quién.
            </p>

            <button
              onClick={() => setShowCreate(true)}
              className="btn-accent mt-6 rounded-2xl px-5 py-3 font-bold"
            >
              Agregar mi primera inversión
            </button>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-100">
            <Search size={40} className="mx-auto mb-4 text-slate-300" />

            <h2 className="text-xl font-black text-slate-800">
              No hay resultados
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Prueba con otro nombre o filtro.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((item) => (
              <InvestmentCard
                key={item.id}
                item={item}
                partnerName={partnerName}
                onSelect={() => setSelectedId(item.id)}
              />
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <InvestmentModal
          partnerName={partnerName}
          accounts={accounts}
          onClose={() => setShowCreate(false)}
          onSave={handleCreate}
        />
      )}
    </main>
  );
}

/* ===================== PIEZAS ===================== */

function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
        active ? "chip-active" : "border-slate-200 bg-white text-slate-500"
      }`}
    >
      {children}
    </button>
  );
}

function MiniStat({ title, value, tone }) {
  const color =
    tone === "good"
      ? "text-emerald-600"
      : tone === "warn"
      ? "text-red-500"
      : "text-slate-900";

  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 sm:p-5">
      <p className="text-sm text-slate-400">{title}</p>

      <p className={`mt-1 truncate text-xl font-black sm:text-2xl ${color}`}>
        {value}
      </p>
    </div>
  );
}

function BalanceCard({ balance, extra, action, className = "" }) {
  const color =
    balance.tone === "owed"
      ? "text-emerald-600"
      : balance.tone === "owe"
      ? "text-red-500"
      : "text-slate-900";

  return (
    <div
      className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 ${className}`}
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">
          Cuentas claras
        </span>

        <Scale size={22} className="text-slate-400" />
      </div>

      <p className="text-lg font-black text-slate-800">{balance.title}</p>

      {balance.tone === "even" ? (
        <p className="mt-1 flex items-center gap-2 text-3xl font-black text-slate-900">
          <Check size={28} className="text-emerald-600" />
          $0
        </p>
      ) : (
        <p className={`mt-1 text-4xl font-black ${color}`}>
          {money(balance.amount)}
        </p>
      )}

      <p className="mt-2 text-sm text-slate-400">{balance.text}</p>

      {extra && <p className="mt-3 text-xs font-bold text-slate-500">{extra}</p>}

      {action}
    </div>
  );
}

function PersonCard({ label, percent, share, paid, remaining, kind, onRename }) {
  const isMe = kind === "me";
  const progress = share > 0 ? Math.min(100, Math.round((paid / share) * 100)) : 0;

  return (
    <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="mb-4 flex items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black ${
            isMe
              ? "bg-violet-50 text-violet-600"
              : "bg-emerald-50 text-emerald-600"
          }`}
        >
          {label.trim().charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-800">{label}</p>
          <p className="text-xs text-slate-400">le toca el {percent}%</p>
        </div>

        {onRename && (
          <button
            onClick={onRename}
            aria-label="Cambiar nombre"
            className="rounded-xl p-2 text-slate-300 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <Pencil size={15} />
          </button>
        )}
      </div>

      <div className="mb-2 flex items-end justify-between">
        <div>
          <p className="text-xs text-slate-400">Su parte</p>
          <p className="text-xl font-black text-slate-900">{money(share)}</p>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-400">Ha pagado</p>
          <p className="text-xl font-black text-slate-900">{money(paid)}</p>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="progress-fill h-full rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-slate-400">
        {remaining > 0
          ? `Le faltan ${money(remaining)} para completar su parte`
          : "Parte completa ✓"}
      </p>
    </div>
  );
}

function PaymentRow({ payment, partnerName, accountName, onDelete }) {
  const isMe = payment.paidBy === "me";
  const isSettle = payment.kind === "settle";
  const who = isMe ? "Tú" : partnerName;

  return (
    <div className="group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-slate-50">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black ${
          isMe
            ? "bg-violet-50 text-violet-600"
            : "bg-emerald-50 text-emerald-600"
        }`}
      >
        {who.trim().charAt(0).toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-slate-800">
          {isSettle
            ? isMe
              ? `Abono: le pagaste a ${partnerName}`
              : `Abono: ${partnerName} te pagó`
            : isMe
            ? "Pagaste tú"
            : `Pagó ${partnerName}`}
        </p>

        <p className="truncate text-xs text-slate-400">
          {[payment.note, accountName && `Descontado de ${accountName}`]
            .filter(Boolean)
            .join(" · ") || payment.date}
        </p>
      </div>

      <div className="text-right">
        <p className="font-black text-slate-900">{money(payment.amount)}</p>
        <p className="text-[11px] text-slate-400">{payment.date}</p>
      </div>

      <button
        onClick={() => onDelete(payment.id)}
        aria-label="Eliminar pago"
        className="row-action rounded-xl p-2 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}

function InvestmentCard({ item, partnerName, onSelect }) {
  const calc = calcInvestment(item);
  const balance = describeBalance(calc.net, partnerName);

  return (
    <button
      onClick={onSelect}
      className="group relative w-full overflow-hidden rounded-3xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
            {categoryIcon(item.category)}
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-bold text-slate-900">{item.name}</h3>

            <p className="text-sm text-slate-400">
              {item.category} · {item.date}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            calc.completed
              ? "bg-emerald-50 text-emerald-600"
              : "bg-violet-50 text-violet-600"
          }`}
        >
          {calc.completed ? "Pagada" : `${calc.progress}%`}
        </span>
      </div>

      <p className="text-sm text-slate-400">Valor total</p>
      <p className="mb-4 text-3xl font-black text-slate-900">
        {money(calc.total)}
      </p>

      <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="progress-fill h-full rounded-full transition-all duration-500"
          style={{ width: `${calc.progress}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-violet-50 p-3">
          <p className="text-[11px] text-slate-400">Tu parte</p>
          <p className="text-sm font-bold text-violet-600">
            {money(calc.myShare)}
          </p>
        </div>

        <div className="rounded-2xl bg-emerald-50 p-3">
          <p className="truncate text-[11px] text-slate-400">{partnerName}</p>
          <p className="text-sm font-bold text-emerald-600">
            {money(calc.partnerShare)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="font-bold text-slate-500">
          {balance.tone === "even"
            ? calc.paid > 0
              ? "A mano ✓"
              : "Sin pagos aún"
            : `${balance.title} ${money(balance.amount)}`}
        </span>

        <ChevronRight
          size={18}
          className="text-slate-300 transition group-hover:translate-x-1"
        />
      </div>
    </button>
  );
}
