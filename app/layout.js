import "./globals.css";
import { ConfirmProvider } from "../components/ConfirmDialog";

export const metadata = {
  title: "Mis Finanzas",
  description: "Control personal de ingresos, gastos y ahorros",
};

/*
 * Este script corre ANTES de que se pinte la página y aplica el tema
 * guardado (modo + color). Así no hay parpadeo blanco al cargar en oscuro.
 */
const themeScript = `
(function () {
  try {
    var mode = localStorage.getItem('mf-mode') || 'system';
    var accent = localStorage.getItem('mf-accent') || 'slate';
    var theme = mode === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : mode;
    var root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
    root.style.colorScheme = theme === 'light' ? 'light' : 'dark';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ConfirmProvider>{children}</ConfirmProvider>
      </body>
    </html>
  );
}