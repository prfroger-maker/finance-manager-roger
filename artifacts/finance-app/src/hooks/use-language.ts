import { useState, useEffect } from "react";

export type Language = "en" | "pt" | "de";

type Translations = Record<string, Record<Language, string>>;

const translations: Translations = {
  // Navigation
  "Dashboard": { en: "Dashboard", pt: "Painel", de: "Übersicht" },
  "Income": { en: "Income", pt: "Receitas", de: "Einnahmen" },
  "Expenses": { en: "Expenses", pt: "Despesas", de: "Ausgaben" },
  "Installments": { en: "Installments", pt: "Parcelas", de: "Ratenzahlung" },
  "Recurring Bills": { en: "Recurring Bills", pt: "Contas Fixas", de: "Wiederkehrende Rechnungen" },
  "PayPal": { en: "PayPal", pt: "PayPal", de: "PayPal" },
  "Savings Goals": { en: "Savings Goals", pt: "Metas de Poupança", de: "Sparziele" },
  "Budget": { en: "Budget", pt: "Orçamento", de: "Budget" },

  // Common
  "Add": { en: "Add", pt: "Adicionar", de: "Hinzufügen" },
  "Delete": { en: "Delete", pt: "Excluir", de: "Löschen" },
  "Cancel": { en: "Cancel", pt: "Cancelar", de: "Abbrechen" },
  "Save": { en: "Save", pt: "Salvar", de: "Speichern" },
  "Edit": { en: "Edit", pt: "Editar", de: "Bearbeiten" },
  "Search": { en: "Search", pt: "Buscar", de: "Suchen" },
  "Loading": { en: "Loading", pt: "Carregando", de: "Wird geladen" },
  "Error": { en: "Error", pt: "Erro", de: "Fehler" },
  "No data": { en: "No data", pt: "Sem dados", de: "Keine Daten" },

  // Dashboard
  "Welcome back!": { en: "Welcome back!", pt: "Bem-vindo!", de: "Willkommen zurück!" },
  "Financial Summary for": { en: "Here is your financial summary for", pt: "Aqui está o seu resumo financeiro de", de: "Hier ist Ihre finanzielle Zusammenfassung für" },
  "Total Income": { en: "Total Income", pt: "Receita Total", de: "Gesamteinnahmen" },
  "Total Expenses": { en: "Total Expenses", pt: "Despesas Totais", de: "Gesamtausgaben" },
  "Remaining Budget": { en: "Remaining Budget", pt: "Saldo Disponível", de: "Verfügbares Budget" },
  "Upcoming Bills": { en: "Upcoming Bills", pt: "Próximas Contas", de: "Anstehende Rechnungen" },
  "Income vs Expenses": { en: "Income vs Expenses", pt: "Receitas vs Despesas", de: "Einnahmen vs Ausgaben" },
  "Expenses by Category": { en: "Expenses by Category", pt: "Despesas por Categoria", de: "Ausgaben nach Kategorie" },
  "Recent Transactions": { en: "Recent Transactions", pt: "Transações Recentes", de: "Letzte Transaktionen" },
  "Upcoming Payments": { en: "Upcoming Payments", pt: "Próximos Pagamentos", de: "Anstehende Zahlungen" },

  // Income
  "Income Tracking": { en: "Income Tracking", pt: "Rastreamento de Receitas", de: "Einkommensverfolgung" },
  "Add Income": { en: "Add Income", pt: "Adicionar Receita", de: "Einkommen Hinzufügen" },
  "Salary": { en: "Salary", pt: "Salário", de: "Gehalt" },
  "Side Income": { en: "Side Income", pt: "Renda Extra", de: "Nebeneinkommen" },
  "Refund": { en: "Refund", pt: "Reembolso", de: "Rückerstattung" },
  "Gift": { en: "Gift", pt: "Presente", de: "Geschenk" },
  "Other": { en: "Other", pt: "Outro", de: "Sonstiges" },

  // Expenses
  "Expense Tracking": { en: "Expense Tracking", pt: "Rastreamento de Despesas", de: "Ausgabenverfolgung" },
  "Add Expense": { en: "Add Expense", pt: "Adicionar Despesa", de: "Ausgabe Hinzufügen" },
  "Housing": { en: "Housing", pt: "Moradia", de: "Wohnen" },
  "Food": { en: "Food", pt: "Alimentação", de: "Essen" },
  "Transportation": { en: "Transportation", pt: "Transporte", de: "Transport" },
  "Subscriptions": { en: "Subscriptions", pt: "Assinaturas", de: "Abonnements" },
  "Healthcare": { en: "Healthcare", pt: "Saúde", de: "Gesundheitswesen" },
  "Entertainment": { en: "Entertainment", pt: "Entretenimento", de: "Unterhaltung" },
  "Payment Method": { en: "Payment Method", pt: "Método de Pagamento", de: "Zahlungsmethode" },

  // Installments
  "Installment Plans": { en: "Installment Plans", pt: "Planos de Parcelamento", de: "Ratenzahlungen" },
  "Add Installment": { en: "Add Installment", pt: "Adicionar Parcela", de: "Ratenzahlung Hinzufügen" },
  "Purchase Name": { en: "Purchase Name", pt: "Nome da Compra", de: "Kaufname" },
  "Total Price": { en: "Total Price", pt: "Preço Total", de: "Gesamtpreis" },
  "Total Installments": { en: "Total Installments", pt: "Total de Parcelas", de: "Gesamtraten" },
  "Already Paid": { en: "Already Paid", pt: "Já Pago", de: "Bereits Bezahlt" },
  "Remaining Installments": { en: "Remaining Installments", pt: "Parcelas Restantes", de: "Verbleibende Raten" },
  "Remaining Balance": { en: "Remaining Balance", pt: "Saldo Restante", de: "Verbleibender Betrag" },
  "Provider": { en: "Provider", pt: "Provedor", de: "Anbieter" },
  "Monthly Payment": { en: "Monthly Payment", pt: "Pagamento Mensal", de: "Monatliche Zahlung" },
  "Next Due": { en: "Next Due", pt: "Próximo Vencimento", de: "Nächste Fälligkeit" },

  // Recurring Bills
  "Add Bill": { en: "Add Bill", pt: "Adicionar Conta", de: "Rechnung Hinzufügen" },
  "Title": { en: "Title", pt: "Título", de: "Titel" },
  "Amount": { en: "Amount", pt: "Valor", de: "Betrag" },
  "Due Day": { en: "Due Day", pt: "Dia de Vencimento", de: "Fälligkeitstag" },
  "Frequency": { en: "Frequency", pt: "Frequência", de: "Häufigkeit" },
  "Paid": { en: "Paid", pt: "Pago", de: "Bezahlt" },
  "Reminder": { en: "Reminder", pt: "Lembrete", de: "Erinnerung" },

  // Savings Goals
  "Add Goal": { en: "Add Goal", pt: "Adicionar Meta", de: "Ziel Hinzufügen" },
  "Goal Name": { en: "Goal Name", pt: "Nome da Meta", de: "Zielname" },
  "Target Amount": { en: "Target Amount", pt: "Valor Alvo", de: "Zielbetrag" },
  "Saved So Far": { en: "Saved So Far", pt: "Salvo Até Agora", de: "Bisher Gespart" },
  "Target Date": { en: "Target Date", pt: "Data Alvo", de: "Zieldatum" },
  "Progress": { en: "Progress", pt: "Progresso", de: "Fortschritt" },

  // Budget
  "Budget Planner": { en: "Budget Planner", pt: "Planejador de Orçamento", de: "Budgetplaner" },
  "Total Budget": { en: "Total Budget", pt: "Orçamento Total", de: "Gesamtbudget" },
  "Category Limits": { en: "Category Limits", pt: "Limites por Categoria", de: "Kategorielimits" },
  "Save Budget": { en: "Save Budget", pt: "Salvar Orçamento", de: "Budget Speichern" },
};

export function useLanguage() {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem("app-language") as Language) || "en";
  });

  const setLanguage = (lang: Language) => {
    localStorage.setItem("app-language", lang);
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    if (translations[key]) {
      return translations[key][language] || key;
    }
    return key;
  };

  return { language, setLanguage, t };
}
