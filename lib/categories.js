// lib/categories.js
// Lista central de categorías: agrega aquí las nuevas y aparecen en todo el sistema.

export const EXPENSE_CATEGORIES = [
  { name: "Gasolina", icon: "⛽" },
  { name: "Mercado", icon: "🛒" },
  { name: "Comida", icon: "🍔" },
  { name: "Transporte", icon: "🚌" },
  { name: "Arriendo", icon: "🏠" },
  { name: "Luz", icon: "💡" },
  { name: "Agua", icon: "💧" },
  { name: "Internet", icon: "🌐" },
  { name: "Celular", icon: "📱" },
  { name: "Cuota", icon: "💳" },
  { name: "Gym", icon: "🏋️" },
  { name: "Corte", icon: "💈" },
  { name: "Salud", icon: "💊" },
  { name: "Ropa", icon: "👕" },
  { name: "Ocio", icon: "🎮" },
  { name: "Otros", icon: "📦" },
];

export const SAVING_CATEGORY = { name: "Ahorro", icon: "💰" };

export const CATEGORY_ICONS = Object.fromEntries(
  [...EXPENSE_CATEGORIES, SAVING_CATEGORY].map((c) => [c.name, c.icon])
);