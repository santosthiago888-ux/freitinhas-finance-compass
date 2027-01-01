import type { Category } from "./types";

export const MISSING = "Não informado";

export function money(value: number | null, currency: string | null = "USD") {
  if (value === null || currency === null) return MISSING;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value);
}

export const sum = (values: number[]) =>
  Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100;

export const formatDate = (iso: string) => iso.split("-").reverse().join("/");

export const categoryLabels: Record<Category, string> = {
  FOOD: "Alimentação",
  TRANSPORT: "Transporte",
  HOUSING: "Moradia",
  UTILITIES: "Contas da casa",
  SHOPPING: "Compras",
  HEALTH: "Saúde",
  ENTERTAINMENT: "Lazer e assinaturas",
  INCOME: "Renda",
  TRANSFER: "Transferência",
  DEBT_PAYMENT: "Pagamento de dívida",
};

export const categoryLabel = (category: Category | null) =>
  category ? categoryLabels[category] : MISSING;
