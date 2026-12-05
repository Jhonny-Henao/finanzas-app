/*
 * Módulo de INVERSIONES EN PAREJA
 *
 * Una "inversión" es algo que compran entre los dos (muebles, closet, moto,
 * carro, electrodomésticos...). Cada una tiene:
 *   - un valor total
 *   - un % que le toca a "yo" (por defecto 50 → mitad y mitad)
 *   - una lista de pagos, cada uno marcado con quién lo pagó
 *
 * Con eso se calcula cuánto falta por pagar y quién le debe a quién.
 *
 * Se guarda en su propia llave de localStorage ("mf-investments"), así NO se
 * mezcla ni toca los datos de tus cuentas/quincenas.
 */

const STORAGE_KEY = "mf-investments";

export const DEFAULT_PERCENT = 50;

export const INVESTMENT_CATEGORIES = [
  { name: "Muebles", icon: "🛋️" },
  { name: "Hogar", icon: "🏠" },
  { name: "Electrodomésticos", icon: "🔌" },
  { name: "Tecnología", icon: "💻" },
  { name: "Moto", icon: "🏍️" },
  { name: "Carro", icon: "🚗" },
  { name: "Cocina", icon: "🍳" },
  { name: "Decoración", icon: "🖼️" },
  { name: "Otro", icon: "📦" },
];

export function categoryIcon(name) {
  return INVESTMENT_CATEGORIES.find((c) => c.name === name)?.icon || "📦";
}

/* ===================== DINERO ===================== */

/** Pone los puntos de miles mientras se escribe: "2500000" → "2.500.000" */
export function formatInput(value) {
  const digits = String(value ?? "").replace(/\D/g, "");

  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "2.500.000" → 2500000 */
export function parseInput(value) {
  return Number(String(value ?? "").replace(/\D/g, "")) || 0;
}

/** 150000 → "$150.000" */
export function money(value) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? "-" : "";

  return `${sign}$${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function clampPercent(value) {
  const n = Math.round(Number(value));

  if (!Number.isFinite(n)) {
    return DEFAULT_PERCENT;
  }

  return Math.min(99, Math.max(1, n));
}

/* ===================== GUARDAR / CARGAR ===================== */

function emptyState() {
  return { partnerName: "Mi pareja", items: [] };
}

function normalizeItem(raw) {
  return {
    id: raw.id || crypto.randomUUID(),
    name: String(raw.name || "Sin nombre"),
    category: raw.category || "Otro",
    note: raw.note || "",
    total: Number(raw.total) || 0,
    myPercent: clampPercent(raw.myPercent ?? DEFAULT_PERCENT),
    date: raw.date || "",
    createdAt: raw.createdAt || new Date().toISOString(),
    payments: Array.isArray(raw.payments)
      ? raw.payments.map((p) => ({
          ...p,
          amount: Number(p.amount) || 0,
          paidBy: p.paidBy === "partner" ? "partner" : "me",
        }))
      : [],
  };
}

export function loadInvestments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return emptyState();
    }

    const parsed = JSON.parse(raw);

    return {
      partnerName:
        typeof parsed.partnerName === "string" && parsed.partnerName.trim()
          ? parsed.partnerName.trim()
          : "Mi pareja",
      items: Array.isArray(parsed.items) ? parsed.items.map(normalizeItem) : [],
    };
  } catch {
    return emptyState();
  }
}

export function saveInvestments(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/* ===================== CÁLCULOS ===================== */

/**
 * Todo lo que se puede saber de UNA inversión.
 *
 * `net` es la cuenta entre los dos:
 *   > 0  → tu pareja te debe
 *   < 0  → tú le debes a tu pareja
 *
 * Se calcula sobre lo que YA se pagó: si se han pagado 100 y el reparto es
 * 50/50, a cada uno le tocaba poner 50. Quien puso más, es a quien le deben.
 */
export function calcInvestment(item) {
  const total = Number(item.total) || 0;
  const percent = clampPercent(item.myPercent);

  const myShare = Math.round((total * percent) / 100);
  const partnerShare = total - myShare;

  const payments = item.payments || [];

  // Los "abonos a la deuda" (kind "settle") son plata que se pasan entre los
  // dos para ponerse a mano; NO cuentan como pago de la compra.
  const purchase = payments.filter((p) => p.kind !== "settle");
  const settles = payments.filter((p) => p.kind === "settle");

  const settledByMe = settles
    .filter((p) => p.paidBy === "me")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const settledByPartner = settles
    .filter((p) => p.paidBy === "partner")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const paidByMe = purchase
    .filter((p) => p.paidBy === "me")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const paidByPartner = purchase
    .filter((p) => p.paidBy === "partner")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const paid = paidByMe + paidByPartner;
  const remaining = Math.max(0, total - paid);

  const myFairPart = Math.round((paid * percent) / 100);
  const net = paidByMe - myFairPart + settledByMe - settledByPartner;

  return {
    total,
    percent,
    partnerPercent: 100 - percent,
    myShare,
    partnerShare,
    paidByMe,
    paidByPartner,
    settledByMe,
    settledByPartner,
    paid,
    remaining,
    net,
    progress: total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0,
    completed: total > 0 && paid >= total,
    // Lo que todavía le falta poner a cada uno para llegar a su parte
    myRemaining: Math.max(0, myShare - paidByMe),
    partnerRemaining: Math.max(0, partnerShare - paidByPartner),
  };
}

/** Totales de todas las inversiones juntas. */
export function summarize(items) {
  return items.reduce(
    (acc, item) => {
      const c = calcInvestment(item);

      acc.count += 1;
      acc.completed += c.completed ? 1 : 0;
      acc.total += c.total;
      acc.myShare += c.myShare;
      acc.partnerShare += c.partnerShare;
      acc.paid += c.paid;
      acc.remaining += c.remaining;
      acc.net += c.net;

      return acc;
    },
    {
      count: 0,
      completed: 0,
      total: 0,
      myShare: 0,
      partnerShare: 0,
      paid: 0,
      remaining: 0,
      net: 0,
    }
  );
}

/** Texto listo para mostrar sobre quién le debe a quién. */
export function describeBalance(net, partnerName) {
  const amount = Math.abs(Math.round(net));

  if (amount < 1) {
    return {
      tone: "even",
      title: "Están a mano",
      amount: 0,
      text: "Cada uno ha puesto lo que le corresponde.",
    };
  }

  if (net > 0) {
    return {
      tone: "owed",
      title: `${partnerName} te debe`,
      amount,
      text: "Pusiste más de tu parte hasta ahora.",
    };
  }

  return {
    tone: "owe",
    title: `Le debes a ${partnerName}`,
    amount,
    text: "Tu pareja ha puesto más de su parte hasta ahora.",
  };
}

/* ===================== CREAR PAGOS ===================== */

/**
 * Arma los pagos de un abono.
 *
 *   mode "split"   → cada uno pone su parte según el % (50/50 por defecto)
 *   mode "me"      → lo pagaste tú completo
 *   mode "partner" → lo pagó tu pareja completo
 *
 * Si pasas `accountId`, tu parte se registra también como un gasto
 * ("Inversión") dentro de esa cuenta/quincena. Ese gasto queda ligado al pago
 * para poder borrarlo junto con él.
 */
export function buildPayments({
  amount,
  mode,
  myPercent,
  note,
  itemName,
  accountId,
}) {
  const now = new Date();

  const base = {
    date: now.toLocaleDateString("es-CO"),
    createdAt: now.toISOString(),
    note: (note || "").trim(),
  };

  const percent = clampPercent(myPercent);

  let parts;

  if (mode === "me") {
    parts = [["me", amount]];
  } else if (mode === "partner") {
    parts = [["partner", amount]];
  } else {
    const mine = Math.round((amount * percent) / 100);
    parts = [
      ["me", mine],
      ["partner", amount - mine],
    ];
  }

  const payments = [];
  const transactions = [];

  for (const [paidBy, value] of parts) {
    if (value <= 0) {
      continue;
    }

    const payment = {
      id: crypto.randomUUID(),
      ...base,
      paidBy,
      amount: value,
    };

    if (paidBy === "me" && accountId) {
      const transaction = {
        id: crypto.randomUUID(),
        type: "expense",
        category: "Inversión",
        description: itemName,
        amount: value,
        date: base.date,
        createdAt: base.createdAt,
      };

      payment.accountId = accountId;
      payment.transactionId = transaction.id;
      transactions.push(transaction);
    }

    payments.push(payment);
  }

  return { payments, transactions };
}

/* ===================== ABONOS A LA DEUDA ===================== */

/**
 * Plata que se pasan entre los dos para ponerse a mano.
 *
 *   paidBy "me"      → le pagaste a tu pareja (baja lo que le debes)
 *   paidBy "partner" → tu pareja te pagó a ti (baja lo que te debe)
 *
 * Si pasas `accountId` y le pagaste tú, se descuenta de esa cuenta como gasto
 * "Inversión", igual que los pagos normales.
 */
export function buildSettlement({ amount, paidBy, note, itemName, accountId }) {
  const now = new Date();

  const payment = {
    id: crypto.randomUUID(),
    kind: "settle",
    paidBy,
    amount,
    note: (note || "").trim(),
    date: now.toLocaleDateString("es-CO"),
    createdAt: now.toISOString(),
  };

  const transactions = [];

  if (paidBy === "me" && accountId) {
    const transaction = {
      id: crypto.randomUUID(),
      type: "expense",
      category: "Inversión",
      description: `Abono deuda: ${itemName}`,
      amount,
      date: payment.date,
      createdAt: payment.createdAt,
    };

    payment.accountId = accountId;
    payment.transactionId = transaction.id;
    transactions.push(transaction);
  }

  return { payments: [payment], transactions };
}
