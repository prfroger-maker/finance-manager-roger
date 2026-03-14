import { useState } from "react";

export type Language = "en" | "pt" | "de";

type Translations = Record<string, Record<Language, string>>;

const translations: Translations = {
  // ── Navigation ─────────────────────────────────────────────────────────────
  "Dashboard":        { en: "Dashboard",        pt: "Painel",          de: "Übersicht" },
  "Income":           { en: "Income",            pt: "Receitas",        de: "Einnahmen" },
  "Expenses":         { en: "Expenses",          pt: "Despesas",        de: "Ausgaben" },
  "Installments":     { en: "Installments",      pt: "Parcelas",        de: "Ratenzahlung" },
  "Recurring Bills":  { en: "Recurring Bills",   pt: "Contas Fixas",    de: "Wiederkehrende Rechnungen" },
  "PayPal":           { en: "PayPal",            pt: "PayPal",          de: "PayPal" },
  "Savings Goals":    { en: "Savings Goals",     pt: "Metas de Poupança", de: "Sparziele" },
  "Budget":           { en: "Budget",            pt: "Orçamento",       de: "Budget" },

  // ── Common ──────────────────────────────────────────────────────────────────
  "Add":              { en: "Add",               pt: "Adicionar",       de: "Hinzufügen" },
  "Delete":           { en: "Delete",            pt: "Excluir",         de: "Löschen" },
  "Cancel":           { en: "Cancel",            pt: "Cancelar",        de: "Abbrechen" },
  "Save":             { en: "Save",              pt: "Salvar",          de: "Speichern" },
  "Saving":           { en: "Saving",            pt: "Salvando",        de: "Speichern" },
  "Edit":             { en: "Edit",              pt: "Editar",          de: "Bearbeiten" },
  "Search":           { en: "Search",            pt: "Buscar",          de: "Suchen" },
  "Loading":          { en: "Loading",           pt: "Carregando",      de: "Wird geladen" },
  "Error":            { en: "Error",             pt: "Erro",            de: "Fehler" },
  "No data":          { en: "No data",           pt: "Sem dados",       de: "Keine Daten" },
  "Notes":            { en: "Notes",             pt: "Notas",           de: "Notizen" },
  "Active":           { en: "Active",            pt: "Ativo",           de: "Aktiv" },
  "Completed":        { en: "Completed",         pt: "Concluído",       de: "Abgeschlossen" },
  "Overdue":          { en: "Overdue",           pt: "Atrasado",        de: "Überfällig" },
  "left":             { en: "left",              pt: "restantes",       de: "verbleibend" },
  "Other":            { en: "Other",             pt: "Outro",           de: "Sonstiges" },
  "Weekly":           { en: "Weekly",            pt: "Semanal",         de: "Wöchentlich" },
  "Bi-weekly":        { en: "Bi-weekly",         pt: "Quinzenal",       de: "Zweiwöchentlich" },
  "Monthly":          { en: "Monthly",           pt: "Mensal",          de: "Monatlich" },
  "Quarterly":        { en: "Quarterly",         pt: "Trimestral",      de: "Vierteljährlich" },
  "Yearly":           { en: "Yearly",            pt: "Anual",           de: "Jährlich" },

  // ── Dashboard ────────────────────────────────────────────────────────────────
  "Welcome back!":              { en: "Welcome back!",              pt: "Bem-vindo!",                 de: "Willkommen zurück!" },
  "Financial Summary for":      { en: "Here is your financial summary for", pt: "Resumo financeiro de", de: "Finanzübersicht für" },
  "Total Income":               { en: "Total Income",               pt: "Receita Total",              de: "Gesamteinnahmen" },
  "Total Expenses":             { en: "Total Expenses",             pt: "Despesas Totais",            de: "Gesamtausgaben" },
  "Remaining Budget":           { en: "Remaining Budget",           pt: "Saldo Disponível",           de: "Verfügbares Budget" },
  "Upcoming Bills":             { en: "Upcoming Bills",             pt: "Próximas Contas",            de: "Anstehende Rechnungen" },
  "Income vs Expenses":         { en: "Income vs Expenses",         pt: "Receitas vs Despesas",       de: "Einnahmen vs. Ausgaben" },
  "Expenses by Category":       { en: "Expenses by Category",       pt: "Despesas por Categoria",     de: "Ausgaben nach Kategorie" },
  "Recent Transactions":        { en: "Recent Transactions",        pt: "Transações Recentes",        de: "Letzte Transaktionen" },
  "Upcoming Payments":          { en: "Upcoming Payments",          pt: "Próximos Pagamentos",        de: "Anstehende Zahlungen" },

  // ── Projected Balance (Dashboard card) ──────────────────────────────────────
  "Projected End-of-Month Balance":           { en: "Projected End-of-Month Balance",       pt: "Saldo Projetado no Final do Mês",  de: "Voraussichtlicher Monatsendstand" },
  "Income minus all expenses, bills & installments": { en: "Income minus all expenses, bills & installments", pt: "Receita menos despesas, contas e parcelas", de: "Einnahmen abzgl. Ausgaben, Rechnungen und Raten" },
  "Warning: negative projected balance":      { en: "Warning: negative projected balance",  pt: "Atenção: saldo projetado negativo", de: "Warnung: Negativer Saldo erwartet" },
  "Low projected balance":                    { en: "Low projected balance",                pt: "Saldo projetado baixo",            de: "Geringer Saldo erwartet" },
  "Final Projected Balance":                  { en: "Final Projected Balance",              pt: "Saldo Final Projetado",            de: "Endgültiger Prognosesaldo" },
  "Remaining Installments":                   { en: "Remaining Installments",              pt: "Parcelas Restantes",               de: "Verbleibende Raten" },

  // ── Income ──────────────────────────────────────────────────────────────────
  "Income Tracking":  { en: "Income Tracking",   pt: "Controlo de Receitas",  de: "Einkommensverfolgung" },
  "Add Income":       { en: "Add Income",         pt: "Adicionar Receita",     de: "Einkommen Hinzufügen" },
  "Salary":           { en: "Salary",             pt: "Salário",               de: "Gehalt" },
  "Side Income":      { en: "Side Income",        pt: "Renda Extra",           de: "Nebeneinkommen" },
  "Refund":           { en: "Refund",             pt: "Reembolso",             de: "Rückerstattung" },
  "Gift":             { en: "Gift",               pt: "Presente",              de: "Geschenk" },

  // ── Expenses ─────────────────────────────────────────────────────────────────
  "Expense Tracking": { en: "Expense Tracking",   pt: "Controlo de Despesas",  de: "Ausgabenverfolgung" },
  "Add Expense":      { en: "Add Expense",         pt: "Adicionar Despesa",     de: "Ausgabe Hinzufügen" },
  "Housing":          { en: "Housing",             pt: "Habitação",             de: "Wohnen" },
  "Food":             { en: "Food",                pt: "Alimentação",           de: "Essen" },
  "Transportation":   { en: "Transportation",      pt: "Transporte",            de: "Transport" },
  "Subscriptions":    { en: "Subscriptions",       pt: "Assinaturas",           de: "Abonnements" },
  "Healthcare":       { en: "Healthcare",          pt: "Saúde",                 de: "Gesundheit" },
  "Entertainment":    { en: "Entertainment",       pt: "Entretenimento",        de: "Unterhaltung" },
  "Payment Method":   { en: "Payment Method",      pt: "Método de Pagamento",   de: "Zahlungsmethode" },

  // ── Installments ─────────────────────────────────────────────────────────────
  "Installment Plans": { en: "Installment Plans",   pt: "Planos de Parcelamento", de: "Ratenzahlungspläne" },
  "Add Installment":   { en: "Add Installment",      pt: "Adicionar Parcela",      de: "Rate Hinzufügen" },
  "Purchase Name":     { en: "Purchase Name",        pt: "Nome da Compra",          de: "Kaufbezeichnung" },
  "Total Price":       { en: "Total Price",           pt: "Preço Total",             de: "Gesamtpreis" },
  "Total Installments":{ en: "Total Installments",   pt: "Total de Parcelas",       de: "Gesamtanzahl Raten" },
  "Already Paid":      { en: "Already Paid",          pt: "Já Pago",                 de: "Bereits Bezahlt" },
  "Remaining Balance": { en: "Remaining Balance",     pt: "Saldo Restante",          de: "Verbleibender Betrag" },
  "Provider":          { en: "Provider",              pt: "Fornecedor",              de: "Anbieter" },
  "Monthly Payment":   { en: "Monthly Payment",       pt: "Prestação Mensal",        de: "Monatliche Rate" },
  "Next Due":          { en: "Next Due",              pt: "Próximo Vencimento",      de: "Nächste Fälligkeit" },
  "First Payment Date":{ en: "First Payment Date",   pt: "Data da 1.ª Prestação",   de: "Erstzahlungsdatum" },
  "Progress":          { en: "Progress",              pt: "Progresso",               de: "Fortschritt" },
  "Active Plans":      { en: "Active Plans",          pt: "Planos Ativos",           de: "Aktive Pläne" },
  "Monthly Total":     { en: "Monthly Total",         pt: "Total Mensal",            de: "Monatliche Gesamtrate" },
  "Total Owed":        { en: "Total Owed",            pt: "Total em Dívida",         de: "Gesamtschuld" },
  "Frequency":         { en: "Frequency",             pt: "Frequência",              de: "Häufigkeit" },
  "Credit Card":       { en: "Credit Card",           pt: "Cartão de Crédito",       de: "Kreditkarte" },
  "Store Financing":   { en: "Store Financing",       pt: "Financiamento da Loja",   de: "Ladenfinanzierung" },
  "Track PayPal, Klarna, credit card, and other instalment plans.": {
    en: "Track PayPal, Klarna, credit card, and other instalment plans.",
    pt: "Acompanhe parcelas do PayPal, Klarna, cartão de crédito e outros.",
    de: "Verfolgen Sie PayPal-, Klarna-, Kreditkarten- und andere Ratenpläne.",
  },
  "No installment plans yet": {
    en: "No installment plans yet",
    pt: "Nenhum plano de parcelamento ainda",
    de: "Noch keine Ratenpläne",
  },
  "Add your PayPal, Klarna, or credit card instalment plans to track what you owe each month.": {
    en: "Add your PayPal, Klarna, or credit card instalment plans to track what you owe each month.",
    pt: "Adicione os seus planos de parcelamento do PayPal, Klarna ou cartão de crédito para acompanhar o que deve por mês.",
    de: "Fügen Sie Ihre PayPal-, Klarna- oder Kreditkartenraten hinzu, um Ihre monatlichen Schulden zu verfolgen.",
  },
  "Installment added":   { en: "Installment added",   pt: "Parcela adicionada",    de: "Rate hinzugefügt" },
  "Installment removed": { en: "Installment removed", pt: "Parcela removida",      de: "Rate entfernt" },
  "Error saving installment": { en: "Error saving installment", pt: "Erro ao salvar parcela", de: "Fehler beim Speichern der Rate" },
  "e.g. MacBook Pro, Samsung TV": {
    en: "e.g. MacBook Pro, Samsung TV",
    pt: "ex.: MacBook Pro, Samsung TV",
    de: "z. B. MacBook Pro, Samsung TV",
  },

  // ── Recurring Bills ──────────────────────────────────────────────────────────
  "Add Bill":           { en: "Add Bill",            pt: "Adicionar Conta",         de: "Rechnung Hinzufügen" },
  "Bill Name":          { en: "Bill Name",            pt: "Nome da Conta",           de: "Rechnungsname" },
  "Title":              { en: "Title",                pt: "Título",                  de: "Titel" },
  "Amount":             { en: "Amount",               pt: "Valor",                   de: "Betrag" },
  "Due Day":            { en: "Due Day",              pt: "Dia de Vencimento",       de: "Fälligkeitstag" },
  "Paid":               { en: "Paid",                 pt: "Pago",                    de: "Bezahlt" },
  "Reminder":           { en: "Reminder",             pt: "Lembrete",                de: "Erinnerung" },
  "Bill added successfully":  { en: "Bill added successfully",  pt: "Conta adicionada com sucesso",  de: "Rechnung erfolgreich hinzugefügt" },
  "Bill removed":             { en: "Bill removed",            pt: "Conta removida",                de: "Rechnung entfernt" },
  "Failed to delete":         { en: "Failed to delete",        pt: "Falha ao eliminar",             de: "Löschen fehlgeschlagen" },
  "Failed to update":         { en: "Failed to update",        pt: "Falha ao atualizar",            de: "Aktualisierung fehlgeschlagen" },

  // Bill categories
  "Rent / Housing":     { en: "Rent / Housing",       pt: "Renda / Habitação",       de: "Miete / Wohnen" },
  "Electricity":        { en: "Electricity",           pt: "Eletricidade",            de: "Strom" },
  "Water":              { en: "Water",                 pt: "Água",                    de: "Wasser" },
  "Gas":                { en: "Gas",                   pt: "Gás",                     de: "Gas" },
  "Internet":           { en: "Internet",              pt: "Internet",                de: "Internet" },
  "Mobile Phone":       { en: "Mobile Phone",          pt: "Telemóvel / Telefone",    de: "Mobiltelefon" },
  "Insurance":          { en: "Insurance",             pt: "Seguro",                  de: "Versicherung" },
  "Subscription":       { en: "Subscription",          pt: "Assinatura",              de: "Abonnement" },
  "School / Education": { en: "School / Education",    pt: "Escola / Educação",       de: "Schule / Bildung" },
  "Loan":               { en: "Loan",                  pt: "Empréstimo",              de: "Darlehen" },

  // Bill page UI
  "Monthly fixed obligations — toggle each one as you pay it.": {
    en: "Monthly fixed obligations — toggle each one as you pay it.",
    pt: "Contas mensais fixas — marque cada uma à medida que paga.",
    de: "Monatliche Fixkosten — markieren Sie jede nach Zahlung.",
  },
  "Total Monthly":       { en: "Total Monthly",        pt: "Total Mensal",            de: "Monatlich Gesamt" },
  "Still Due":           { en: "Still Due",             pt: "Ainda a Pagar",           de: "Noch Fällig" },
  "Paid This Month":     { en: "Paid This Month",       pt: "Pago Este Mês",           de: "Diesen Monat Bezahlt" },
  "Monthly Progress":    { en: "Monthly Progress",      pt: "Progresso Mensal",        de: "Monatlicher Fortschritt" },
  "No recurring bills yet": {
    en: "No recurring bills yet",
    pt: "Nenhuma conta recorrente ainda",
    de: "Noch keine wiederkehrenden Rechnungen",
  },
  "Add your rent, electricity, internet and other fixed monthly costs here.": {
    en: "Add your rent, electricity, internet and other fixed monthly costs here.",
    pt: "Adicione aqui a sua renda, eletricidade, internet e outros custos mensais fixos.",
    de: "Fügen Sie hier Miete, Strom, Internet und andere monatliche Fixkosten hinzu.",
  },
  "Add First Bill": { en: "Add First Bill", pt: "Adicionar Primeira Conta", de: "Erste Rechnung Hinzufügen" },
  "Remove this recurring bill?": {
    en: "Remove this recurring bill?",
    pt: "Remover esta conta recorrente?",
    de: "Diese wiederkehrende Rechnung entfernen?",
  },
  "✓ Marked as paid":    { en: "✓ Marked as paid",     pt: "✓ Marcada como paga",     de: "✓ Als bezahlt markiert" },
  "Marked as unpaid":    { en: "Marked as unpaid",      pt: "Marcada como não paga",   de: "Als nicht bezahlt markiert" },

  // ── Savings Goals ─────────────────────────────────────────────────────────────
  "Add Goal":       { en: "Add Goal",       pt: "Adicionar Meta",    de: "Ziel Hinzufügen" },
  "Goal Name":      { en: "Goal Name",      pt: "Nome da Meta",      de: "Zielname" },
  "Target Amount":  { en: "Target Amount",  pt: "Valor Alvo",        de: "Zielbetrag" },
  "Saved So Far":   { en: "Saved So Far",   pt: "Poupado até Agora", de: "Bisher Gespart" },
  "Target Date":    { en: "Target Date",    pt: "Data Alvo",         de: "Zieldatum" },

  // ── Budget ───────────────────────────────────────────────────────────────────
  "Budget Planner": { en: "Budget Planner", pt: "Planeador de Orçamento", de: "Budgetplaner" },
  "Total Budget":   { en: "Total Budget",   pt: "Orçamento Total",        de: "Gesamtbudget" },
  "Category Limits":{ en: "Category Limits",pt: "Limites por Categoria",  de: "Kategorielimits" },
  "Save Budget":    { en: "Save Budget",    pt: "Guardar Orçamento",      de: "Budget Speichern" },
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
