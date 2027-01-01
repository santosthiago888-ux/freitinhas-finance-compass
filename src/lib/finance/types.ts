/** Formato inspirado na Plaid: amount positivo = saída, negativo = entrada. */
export type AccountType = "depository" | "credit" | "loan";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  typeLabel: string;
  mask: string | null;
  currency: string | null;
  /** Em contas de crédito e empréstimo, é o valor devido. */
  current: number | null;
  available: number | null;
  limit: number | null;
}

export type Category =
  | "FOOD"
  | "TRANSPORT"
  | "HOUSING"
  | "UTILITIES"
  | "SHOPPING"
  | "HEALTH"
  | "ENTERTAINMENT"
  | "INCOME"
  | "TRANSFER"
  | "DEBT_PAYMENT";

export interface Transaction {
  id: string;
  accountId: string;
  date: string;
  name: string | null;
  amount: number;
  currency: string;
  category: Category | null;
  pending: boolean;
}

/** Contrato que a Etapa 2 passa a preencher com dados vindos do servidor. */
export interface FinanceData {
  coverage: { start: string; end: string };
  accounts: Account[];
  transactions: Transaction[];
}
