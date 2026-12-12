import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/index.css";
import { ExpensesProvider } from "./context/ExpensesContext";

try {
  const savedSettings = JSON.parse(localStorage.getItem('@expensetracker/settings') || '{}')
  if (savedSettings.darkMode) {
    document.documentElement.dataset.theme = 'dark'
  }
} catch {
  // Si localStorage falla o tiene JSON inválido, sigue con el tema claro
}
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ExpensesProvider>
      <App />
    </ExpensesProvider>
  </React.StrictMode>,
);

