import { categoryLabel, categoryLabels, formatDate, MISSING, money, sum } from "./format";
import { normalize, parse, type Period, type Query } from "./parse";
import type { Account, Category, FinanceData, Transaction } from "./types";

export type AccountSection = "cash" | "debt" | "limit";

export interface TransactionItem {
  id: string;
  date: string;
  name: string;
  detail: string;
  amount: number;
  currency: string;
}

export type Block =
  | { type: "text"; text: string }
  | { type: "note"; text: string }
  | { type: "accounts"; accounts: Account[] }
  | { type: "balances"; accounts: Account[]; sections: AccountSection[] }
  | { type: "transactions"; title: string; total?: number; items: TransactionItem[] }
  | { type: "figures"; title: string; rows: { label: string; hint?: string; value: number }[] };

export interface Reply {
  blocks: Block[];
  suggestions: string[];
  query?: Query;
  rate?: number;
}

export const GREETING = "Olá! Sou o Freitinhas. O que você quer entender sobre suas finanças?";

export const INITIAL_SUGGESTIONS = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Ver minhas últimas transações",
  "Quanto gastei com alimentação?",
  "Resumir minhas movimentações",
];

const text = (value: string): Block => ({ type: "text", text: value });
const note = (value: string): Block => ({ type: "note", text: value });
const limitation = (message: string, suggestions = INITIAL_SUGGESTIONS.slice(1, 5)): Reply => ({
  blocks: [text(message)],
  suggestions,
});

const NOT_CONSUMPTION: (Category | null)[] = ["INCOME", "TRANSFER", "DEBT_PAYMENT"];
const isConsumption = (tx: Transaction) => !NOT_CONSUMPTION.includes(tx.category);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const amounts = (txs: Transaction[]) => sum(txs.map((tx) => tx.amount));
const inPeriod = (tx: Transaction, period: Period) =>
  tx.date >= period.start && tx.date <= period.end;

function matchesTerm(tx: Transaction, term: string) {
  const name = normalize(tx.name ?? "");
  // "restaurantes" também encontra "Restaurante".
  if (term.length > 4 && term.endsWith("s") && name.includes(term.slice(0, -1))) return true;
  return term.length >= 4 ? name.includes(term) : name.split(" ").includes(term);
}

function items(txs: Transaction[], data: FinanceData): TransactionItem[] {
  return txs.map((tx) => ({
    id: tx.id,
    date: tx.date,
    name: tx.name ?? `Estabelecimento: ${MISSING.toLowerCase()}`,
    detail: `${tx.category ? categoryLabel(tx.category) : `Categoria: ${MISSING.toLowerCase()}`} · ${data.accounts.find((a) => a.id === tx.accountId)?.name ?? MISSING}`,
    amount: tx.amount,
    currency: tx.currency,
  }));
}

function lists(txs: Transaction[], data: FinanceData, withTotal: boolean): Block[] {
  // Na lista por data, as pendentes são as mais recentes e vêm primeiro.
  return (withTotal ? [false, true] : [true, false]).flatMap((pending) => {
    const group = txs.filter((tx) => tx.pending === pending);
    return group.length
      ? [
          {
            type: "transactions" as const,
            title: pending ? "Pendentes" : "Confirmadas",
            items: items(group, data),
            ...(withTotal && { total: amounts(group) }),
          },
        ]
      : [];
  });
}

export function respond(message: string, data: FinanceData, previous?: Query): Reply {
  const coverage = `${formatDate(data.coverage.start)} a ${formatDate(data.coverage.end)}`;
  const parsed = parse(message, data.coverage.end, previous);

  switch (parsed.kind) {
    case "hello":
      return { blocks: [text(GREETING)], suggestions: INITIAL_SUGGESTIONS };
    case "thanks":
      return {
        blocks: [text("De nada! Quando quiser, é só perguntar.")],
        suggestions: INITIAL_SUGGESTIONS.slice(0, 3),
      };
    case "help":
      return {
        blocks: [
          text(
            `Posso mostrar contas, saldos, dívidas, limites e transações, somar gastos por categoria ou estabelecimento e comparar meses. Os dados fictícios vão de ${coverage}.`,
          ),
        ],
        suggestions: INITIAL_SUGGESTIONS,
      };
    case "action":
      return limitation(
        "Eu só consulto informações: não faço pagamentos, transferências nem mudanças nas suas contas. Posso ajudar a entender o que já aconteceu:",
      );
    case "forecast":
      return limitation(
        `Não faço previsões nem recomendações financeiras, porque os dados só mostram o que já foi registrado, de ${coverage}. Você pode perguntar:`,
      );
    case "range":
      return limitation(
        `Não consigo usar esse período ou essa comparação. Consulto um dia, um mês ou os últimos dias, e comparo o consumo de dois meses. Os dados vão de ${coverage}.`,
        [
          "Quanto gastei em dezembro?",
          "Comparar novembro e dezembro",
          "Transações dos últimos 7 dias",
        ],
      );
    case "rate":
      return limitation(
        "Seus valores estão em dólar (USD). Não tenho uma cotação oficial nesta demonstração, então não vou estimar. Para converter, informe a cotação no pedido, assim: “Consultar meus saldos em reais com cotação” seguido do valor de US$ 1,00 em reais.",
        ["Consultar meus saldos", "Resumir minhas movimentações"],
      );
    case "unknown":
      return limitation(
        "Não encontrei uma forma segura de responder a isso com os dados que tenho, e prefiro não adivinhar. Posso ajudar com contas, saldos, transações e gastos. Por exemplo:",
      );
  }

  const { query } = parsed;
  const reply = answer(query, data, coverage);
  // Limitações não viram contexto para a próxima pergunta.
  if (!reply.query) return reply;
  if (query.rate) {
    reply.rate = query.rate;
    reply.blocks.push(
      note(
        `Conversão aproximada com a cotação informada por você: US$ 1,00 = R$ ${query.rate.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 6 })}. Não é uma cotação oficial, e seus valores continuam em USD.`,
      ),
    );
  }
  return reply;
}

function answer(query: Query, data: FinanceData, coverage: string): Reply {
  const { intent } = query;
  const accounts = query.accountIds
    ? data.accounts.filter((account) => query.accountIds?.includes(account.id))
    : data.accounts;
  const isAccountQuery = ["accounts", "balances", "debts", "limits"].includes(intent);

  const unknownIndex = (query.terms ?? []).findIndex(
    (term) => isAccountQuery || !data.transactions.some((tx) => matchesTerm(tx, term)),
  );
  const unknownTerm = query.termLabels?.[unknownIndex] ?? query.terms?.[unknownIndex];
  if (unknownTerm)
    return limitation(
      isAccountQuery
        ? `Não consigo filtrar suas contas por “${unknownTerm}”. Você pode perguntar:`
        : `Não encontrei “${unknownTerm}” nos dados de ${coverage}, então não posso calcular esse pedido. Consigo filtrar por estabelecimento, conta, mês ou por estas categorias: ${Object.entries(
            categoryLabels,
          )
            .filter(([key]) => !NOT_CONSUMPTION.includes(key as Category))
            .map(([, label]) => label.toLowerCase())
            .join(", ")}.`,
    );

  if (isAccountQuery) {
    if (query.period)
      return limitation(
        `Só tenho os saldos da data de referência, ${formatDate(data.coverage.end)}. Não há histórico de saldos para consultar outro período.`,
        ["Consultar meus saldos", "Resumir minhas movimentações"],
      );
    return answerAccounts(query, accounts, data.coverage.end);
  }

  const periods = query.months?.length ? query.months : query.period ? [query.period] : [];
  const outside = periods.find((p) => p.end < data.coverage.start || p.start > data.coverage.end);
  if (outside)
    return limitation(
      `Não tenho dados de ${outside.label}. Esta demonstração cobre apenas ${coverage}.`,
      ["Quanto gastei em novembro?", "Quanto gastei em dezembro?", "Resumir minhas movimentações"],
    );

  const matching = data.transactions
    .filter(
      (tx) =>
        (!query.accountIds || query.accountIds.includes(tx.accountId)) &&
        (!query.category || tx.category === query.category) &&
        (query.terms ?? []).every((term) => matchesTerm(tx, term)) &&
        (!query.pendingOnly || tx.pending) &&
        (!query.outflow || tx.amount > 0) &&
        (!query.purchases || (isConsumption(tx) && tx.amount > 0)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const scope = [
    query.category && `em ${categoryLabel(query.category).toLowerCase()}`,
    query.terms && `com “${(query.termLabels ?? query.terms).join(" ")}”`,
    query.accountIds && `em ${accounts.map((a) => a.name).join(" e ")}`,
  ]
    .filter(Boolean)
    .join(", ");
  const scoped = scope ? ` ${scope}` : "";

  const december: Period = {
    start: `${data.coverage.end.slice(0, 7)}-01`,
    end: data.coverage.end,
    label: "dezembro de 2026",
  };
  const november: Period = { start: "2026-11-01", end: "2026-11-30", label: "novembro de 2026" };

  if (intent === "compare") {
    const named = query.months ?? [];
    const pair =
      named.length === 2
        ? [...named].sort((a, b) => a.start.localeCompare(b.start))
        : [november, december];
    const rows = pair.map((period) => {
      const group = matching.filter((tx) => isConsumption(tx) && inPeriod(tx, period));
      return {
        label: period.label,
        hint: `${money(amounts(group.filter((tx) => tx.pending)))} pendentes, fora do total`,
        value: amounts(group.filter((tx) => !tx.pending)),
      };
    });
    const [first, second] = rows;
    if (!first || !second || first.label === second.label)
      return limitation("Para comparar, preciso de dois meses diferentes.", [
        "Comparar novembro e dezembro",
      ]);
    const difference = sum([second.value, -first.value]);
    const together = ` Somando os dois meses, são ${money(sum([first.value, second.value]))}.`;
    return {
      query,
      blocks: [
        text(
          difference === 0
            ? `Seu consumo confirmado${scoped} foi igual nos dois meses.${together}`
            : `Seu consumo confirmado${scoped} foi ${money(Math.abs(difference))} ${difference > 0 ? "maior" : "menor"} em ${second.label} do que em ${first.label}.${together}`,
        ),
        { type: "figures", title: "Consumo confirmado", rows },
        note(CONSUMPTION_NOTE),
      ],
      suggestions: ["Quanto gastei em dezembro?", "Quais foram meus maiores gastos?"],
    };
  }

  const coverageNote =
    query.period &&
    (query.period.start < data.coverage.start || query.period.end > data.coverage.end)
      ? [note(`Atenção: só há dados de ${coverage}. O restante do período não está incluído.`)]
      : [];

  if (intent === "transactions") {
    const pool = query.period ? matching.filter((tx) => inPeriod(tx, query.period!)) : matching;
    if (query.largest) pool.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    if (!pool.length)
      return {
        query,
        blocks: [
          text(
            `Não encontrei transações${query.pendingOnly ? " pendentes" : ""}${scoped} ${query.period ? `em ${query.period.label}` : `de ${coverage}`}.`,
          ),
        ],
        suggestions: ["Ver minhas últimas transações", "Consultar meus saldos"],
      };
    const shown = pool.slice(
      0,
      query.limit ?? (query.period || scope || query.pendingOnly ? 50 : 10),
    );
    const noun = query.purchases
      ? plural(shown.length, "compra ou gasto", "compras e gastos")
      : query.outflow
        ? plural(shown.length, "saída", "saídas")
        : plural(shown.length, "transação", "transações");
    const order = query.largest
      ? shown.length > 1
        ? ", do maior para o menor valor"
        : " de maior valor"
      : shown.length > 1
        ? ", da mais recente para a mais antiga"
        : query.limit
          ? " mais recente"
          : "";
    const when = query.period ? `em ${query.period.label}` : `de ${coverage}`;
    const moved =
      query.outflow && (query.category === "TRANSFER" || query.category === "DEBT_PAYMENT");
    const target = query.terms ? ` com “${(query.termLabels ?? query.terms).join(" ")}”` : "";
    const pendingCount = shown.filter((tx) => tx.pending).length;
    return {
      query,
      blocks: [
        text(
          `${moved && !query.limit ? `Você ${query.category === "TRANSFER" ? "transferiu" : "pagou"} ${money(amounts(pool.filter((tx) => !tx.pending)))}${query.category === "DEBT_PAYMENT" ? " em dívidas" : ""}${target} ${when}. Isso não conta como consumo.` : `${shown.length === 1 && query.limit ? "Esta é" : `Aqui ${shown.length === 1 ? "está" : "estão"}`} ${shown.length === 1 && query.limit ? (query.purchases ? "sua compra ou gasto" : query.outflow ? "sua saída" : "sua transação") : noun}${shown.length === 1 ? order : ""}${scoped}${query.period ? ` ${when}` : ""}${shown.length > 1 ? order : ""}.`}${pendingCount ? " As pendentes ainda podem mudar ou ser canceladas." : ""}`,
        ),
        ...lists(shown, data, false),
        ...(pool.length > shown.length && !query.limit
          ? [
              note(
                `Mostrando ${shown.length} de ${pool.length} transações. Peça um mês para ver mais.`,
              ),
            ]
          : []),
        ...coverageNote,
      ],
      suggestions: [
        "Transações pendentes",
        "Transações de dezembro",
        "Resumir minhas movimentações",
      ],
    };
  }

  const period = query.period ?? december;
  const inRange = matching.filter((tx) => inPeriod(tx, period));
  const confirmed = inRange.filter((tx) => !tx.pending);
  const pending = inRange.filter((tx) => tx.pending);

  if (intent === "income") {
    const income = inRange.filter((tx) => tx.category === "INCOME");
    return {
      query,
      blocks: [
        text(
          income.length
            ? `Você recebeu ${money(-amounts(income.filter((tx) => !tx.pending)))} de renda confirmada${scoped} em ${period.label}.`
            : `Não encontrei renda${scoped} em ${period.label}.`,
        ),
        ...lists(income, data, false),
        note(
          "Transferências entre contas, pagamentos do cartão e reembolsos não contam como renda.",
        ),
        ...coverageNote,
      ],
      suggestions: ["Quanto recebi em novembro?", "Resumir minhas movimentações"],
    };
  }

  if (intent === "summary") {
    // Pagamentos e transferências aparecem nas duas contas; somamos só a saída.
    const out = (category: Category) =>
      amounts(confirmed.filter((tx) => tx.category === category && tx.amount > 0));
    const consumption = amounts(confirmed.filter(isConsumption));
    const income = -amounts(confirmed.filter((tx) => tx.category === "INCOME")) || 0;
    const pendingOut = amounts(pending.filter((tx) => tx.amount > 0));
    return {
      query,
      blocks: [
        text(
          query.pendingOnly
            ? `Há ${money(pendingOut)} em saídas pendentes${scoped} em ${period.label}.`
            : `Em ${period.label}${scoped}, entraram ${money(income)} de renda e seu consumo confirmado foi de ${money(consumption)}.`,
        ),
        ...(query.pendingOnly
          ? []
          : [
              {
                type: "figures" as const,
                title: "Movimentações confirmadas",
                rows: [
                  { label: "Renda", value: income },
                  { label: "Consumo", hint: "Já descontados os reembolsos", value: consumption },
                  {
                    label: "Pagamentos de dívidas",
                    hint: "Cartão e empréstimo",
                    value: out("DEBT_PAYMENT"),
                  },
                  {
                    label: "Transferências enviadas",
                    hint: "Não contam como consumo",
                    value: out("TRANSFER"),
                  },
                ],
              },
            ]),
        {
          type: "figures",
          title: "Pendentes",
          rows: [
            {
              label: "Saídas pendentes",
              hint: `${plural(pending.length, "transação", "transações")}, fora dos valores confirmados`,
              value: pendingOut,
            },
          ],
        },
        ...coverageNote,
      ],
      suggestions: [
        "Quanto gastei por categoria?",
        "Comparar novembro e dezembro",
        "Transações pendentes",
      ],
    };
  }

  // Gastos
  const spent = confirmed.filter(isConsumption);
  const spentPending = pending.filter(isConsumption);
  const nonConsumption = confirmed.filter((tx) => !isConsumption(tx) && tx.amount > 0);
  if (!spent.length && !spentPending.length)
    return {
      query,
      blocks: [
        text(`Não encontrei consumo${scoped} em ${period.label}.`),
        ...(nonConsumption.length
          ? [
              ...lists(nonConsumption, data, false),
              note(
                "Estas saídas são transferências ou pagamentos de dívida, por isso não contam como consumo.",
              ),
            ]
          : []),
        ...coverageNote,
      ],
      suggestions: ["Quanto gastei por categoria?", "Ver minhas últimas transações"],
    };

  const pendingText = spentPending.length
    ? ` Há mais ${money(amounts(spentPending))} em ${plural(spentPending.length, "transação pendente", "transações pendentes")}, fora desse total.`
    : "";
  const headline = text(
    query.pendingOnly
      ? `Seu consumo pendente${scoped} em ${period.label} é de ${money(amounts(spentPending))}. Esses valores ainda podem mudar.`
      : `Seu consumo confirmado${scoped} em ${period.label} foi de ${money(amounts(spent))}.${pendingText}`,
  );
  const suggestions = [
    "Comparar novembro e dezembro",
    "Quais foram meus maiores gastos?",
    "Transações pendentes",
  ];

  if (query.largest) {
    const purchases = [...spent, ...spentPending]
      .filter((tx) => tx.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, query.limit ?? 5);
    return {
      query,
      blocks: [
        text(
          `${purchases.length === 1 ? "Este é seu maior gasto" : "Estes são seus maiores gastos"}${scoped} em ${period.label}.`,
        ),
        ...lists(purchases, data, false),
        note(CONSUMPTION_NOTE),
        ...coverageNote,
      ],
      suggestions: ["Quanto gastei por categoria?", "Comparar novembro e dezembro"],
    };
  }

  if (query.category || query.terms || query.pendingOnly)
    return {
      query,
      blocks: [headline, ...lists([...spent, ...spentPending], data, true), ...coverageNote],
      suggestions,
    };

  const byCategory = [...new Set(spent.map((tx) => tx.category))]
    .map((category) => ({
      label: category ? categoryLabel(category) : `Categoria: ${MISSING.toLowerCase()}`,
      value: amounts(spent.filter((tx) => tx.category === category)),
    }))
    .sort((a, b) => b.value - a.value);
  return {
    query,
    blocks: [
      headline,
      ...(byCategory.length
        ? [
            {
              type: "figures" as const,
              title: "Consumo confirmado por categoria",
              rows: byCategory,
            },
          ]
        : lists(spentPending, data, true)),
      note(CONSUMPTION_NOTE),
      ...coverageNote,
    ],
    suggestions,
  };
}

const CONSUMPTION_NOTE =
  "Reembolsos são descontados. Transferências e pagamentos do cartão ou do empréstimo ficam fora do consumo.";

function answerAccounts(query: Query, accounts: Account[], date: string): Reply {
  const cash = accounts.filter((a) => a.type === "depository");
  const debts = accounts.filter((a) => a.type !== "depository");
  const credit = accounts.filter((a) => a.type === "credit");
  const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null);
  const debtTotal = sum(known(debts.map((a) => a.current)));

  if (query.intent === "accounts")
    return {
      query,
      blocks: [
        text(
          `Você tem ${plural(accounts.length, "conta", "contas")} nesta demonstração, ${accounts.length === 1 ? "em dólar (USD)" : "todas em dólar (USD)"}.`,
        ),
        { type: "accounts", accounts },
      ],
      suggestions: [
        "Consultar meus saldos",
        "Quais são minhas dívidas?",
        "Qual é meu limite de crédito?",
      ],
    };

  if (query.intent === "debts") {
    if (!debts.length)
      return limitation("Essa conta guarda dinheiro; não há dívida registrada nela.", [
        "Quais são minhas dívidas?",
        "Consultar meus saldos",
      ]);
    return {
      query,
      blocks: [
        text(
          `Em ${formatDate(date)}, o valor devido é de ${money(debtTotal)}. Isso é dívida, não dinheiro disponível.`,
        ),
        { type: "balances", accounts: debts, sections: ["debt"] },
        note("Os dados não informam vencimentos, juros nem o valor da fatura fechada."),
      ],
      suggestions: ["Consultar meus saldos", "Qual é meu limite de crédito?"],
    };
  }

  if (query.intent === "limits") {
    if (!credit.length)
      return limitation("Essa conta não tem limite de crédito informado.", [
        "Qual é meu limite de crédito?",
        "Consultar meus saldos",
      ]);
    return {
      query,
      blocks: [
        text("O limite é crédito que o banco oferece; usar esse valor cria uma dívida."),
        { type: "balances", accounts: credit, sections: ["limit"] },
      ],
      suggestions: ["Quais são minhas dívidas?", "Consultar meus saldos"],
    };
  }

  const sections: AccountSection[] = [
    ...(cash.length ? (["cash"] as const) : []),
    ...(debts.length ? (["debt"] as const) : []),
    ...(credit.length ? (["limit"] as const) : []),
  ];
  const availableTotal = sum(known(cash.map((a) => a.available)));
  const missing = cash.filter((a) => a.available === null);
  const parts: string[] = [];
  if (cash.length && missing.length < cash.length)
    parts.push(`Você tem ${money(availableTotal)} de dinheiro disponível informado.`);
  if (missing.length)
    parts.push(
      `O saldo disponível de ${missing.map((a) => a.name).join(", ")} não foi informado${missing.length < cash.length ? " e ficou fora desse total" : ""}.`,
    );
  if (debts.length) parts.push(`As dívidas somam ${money(debtTotal)} e aparecem separadas.`);
  return {
    query,
    blocks: [
      text(parts.join(" ")),
      { type: "balances", accounts, sections },
      note(
        `Saldos em ${formatDate(date)}. Dívidas e limites de crédito não entram no seu dinheiro.`,
      ),
    ],
    suggestions: [
      "Quais são minhas dívidas?",
      "Transações pendentes",
      "Resumir minhas movimentações",
    ],
  };
}
