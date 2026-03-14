import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, locale?: string) {
  const loc = locale || (typeof window !== "undefined" ? localStorage.getItem("app-language") : null) || "de-DE";
  return new Intl.NumberFormat(loc, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string | undefined | null) {
  if (!dateString) return "";
  try {
    return format(new Date(dateString), "MMM dd, yyyy");
  } catch (e) {
    return dateString;
  }
}

export function formatMonthYear(dateString: string | undefined | null) {
  if (!dateString) return "";
  try {
    return format(new Date(dateString), "MMMM yyyy");
  } catch (e) {
    return dateString;
  }
}

export function getStatusColor(status: string) {
  switch (status.toLowerCase()) {
    case "completed":
    case "active":
      return "bg-success/15 text-success hover:bg-success/25 border-success/20";
    case "pending":
    case "overdue":
      return "bg-destructive/15 text-destructive hover:bg-destructive/25 border-destructive/20";
    case "refunded":
    case "failed":
      return "bg-muted text-muted-foreground hover:bg-muted/80 border-border";
    default:
      return "bg-secondary text-secondary-foreground hover:bg-secondary/80 border-border";
  }
}

export function getCategoryIcon(category: string) {
  // Can be mapped to generic lucide icons if needed in components directly
  return category;
}
