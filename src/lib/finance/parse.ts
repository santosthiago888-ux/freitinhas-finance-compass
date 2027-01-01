import type { Category } from "./types";

export type Intent =
  | "accounts"
  | "balances"
  | "debts"
  | "limits"
  | "transactions"
  | "spending"
  | "income"
  | "summary"
  | "compare";

export interface Period {
  start: string;
  end: string;
  label: string;
}

export interface Query {
  intent: Intent;
  period?: Period;
  months?: Period[];
  category?: Category;
  accountIds?: string[];
  /** Palavras procuradas no nome da transação. */
  terms?: string[];
  /** As mesmas palavras como a pessoa escreveu, com acentos. */
  termLabels?: string[];
  /** Só saídas de dinheiro. */
  outflow?: boolean;
  /** Só compras: sem transferências, pagamentos de dívida ou reembolsos. */
  purchases?: boolean;
  pendingOnly?: boolean;
  largest?: boolean;
  limit?: number;
  rate?: number;
}

export type Parsed =
  | { kind: "query"; query: Query }
  | { kind: "hello" | "thanks" | "help" | "action" | "forecast" | "range" | "rate" | "unknown" };

const MONTHS = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/us\$/g, " dolares ")
    .replace(/r\$/g, " reais ")
    .replace(/(\d)[.,](?=\d)/g, "$1.")
    .replace(/[^a-z0-9/.]+/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const pad = (n: number) => String(n).padStart(2, "0");

function monthPeriod(year: number, month: number): Period {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const name = MONTHS[month - 1] === "marco" ? "março" : (MONTHS[month - 1] ?? "");
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(last)}`,
    label: `${name} de ${year}`,
  };
}

function shiftDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dayPeriod(iso: string): Period {
  return { start: iso, end: iso, label: iso.split("-").reverse().join("/") };
}

const CATEGORIES: [RegExp, Category][] = [
  [/\b(alimentacao|alimentos?|comidas?|comer)\b/, "FOOD"],
  [/\b(transportes?)\b(?! por)/, "TRANSPORT"],
  [/\b(moradia|habitacao)\b/, "HOUSING"],
  [/\b(contas (da|de) casa|servicos da casa)\b/, "UTILITIES"],
  [/\b(com|em|categoria) compras\b/, "SHOPPING"],
  [/\bsaude\b/, "HEALTH"],
  [/\b(lazer( e assinaturas)?|entretenimento|assinaturas?)\b/, "ENTERTAINMENT"],
];

const ACCOUNTS: [RegExp, string][] = [
  [/\b(conta )?corrente\b/, "checking"],
  [/\b(conta )?poupanca\b/, "savings"],
  [/\b(conta )?remunerada\b/, "market"],
  [/\b(cartao|cartoes)( verde| de credito)?\b/, "card"],
  [/\bemprestimos?( estudantil)?\b/, "loan"],
];

const INTENTS: [RegExp, Intent][] = [
  [/\blimites?\b/, "limits"],
  [/\b(dividas?|devo|devendo|fatura|quanto .*pagar)\b/, "debts"],
  [/\b(gastos?|gastei|gastamos|gastando|gastar|despesas?|consumo|consumi|comprei)\b/, "spending"],
  [/\b(receb\w*|entradas?|salario|renda|ganhei|ganhos?)\b/, "income"],
  [/\b(resum\w*|movimentac\w*|visao geral|panorama)\b/, "summary"],
  [
    /\b(transac\w*|extrato|compras?|lancamentos?|transferencias?|reembolsos?|pendentes?)\b/,
    "transactions",
  ],
  [/\b(saldos?|dinheiro|disponive(l|is)|tenho|patrimonio)\b/, "balances"],
  [/\bemprestimos?\b/, "debts"],
  [/\b(contas?|cartao|cartoes)\b/, "accounts"],
];

// Palavras que não mudam o sentido do pedido. Qualquer outra precisa existir nos dados;
// assim um filtro desconhecido nunca é ignorado em silêncio.
const FILLER = new Set(
  `a ao aos as o os um uma e de da do das dos em na no nas nos com por para pra pro que qual quais quanto quantos quantas quando como onde
eu me meu meus minha minhas mim voce foi foram sao esta estao ser tem tenho tinha ha ver veja mostrar mostre mostra mostrem listar liste lista consultar consulte consulta
resumir resuma resumo resume quero queria gostaria saber entender explicar explique dizer diga fala fale favor porfavor pode poderia agora atual atuais ja mais total totais tudo todo todos toda todas
valor valores ultimo ultimos ultima ultimas recente recentes feitas feita fiz tive gasto gastos gastei gastamos gastando gastar despesa despesas consumo consumi comprei receber recebi recebido recebidos recebimentos entrada entradas renda ganhei ganho ganhos
movimentacao movimentacoes visao geral panorama transacao transacoes extrato compra compras lancamento lancamentos saldo saldos dinheiro disponivel disponiveis patrimonio conta contas divida dividas devo devendo fatura pagar limite limites credito
comparar compare comparacao comparativo comparando diferenca entre versus vs categoria categorias freitinhas oi ola dolar dolares usd reais real brl converter converta conversao cotacao cambio taxa usando financas bancarias bancaria banco hoje mesmo so somente apenas pendente pendentes maior maiores aqui isso ate
paguei pagamos pagamento pagamentos transferi transferimos saida saidas falta faltam`
    .split(/\s+/)
    .filter(Boolean),
);

export function parse(text: string, referenceDate: string, previous?: Query): Parsed {
  let rest = normalize(text);
  const original = rest;
  const has = (re: RegExp) => re.test(original);
  const take = (re: RegExp) => {
    const match = rest.match(re);
    if (match) rest = rest.replace(re, " ").replace(/\s+/g, " ").trim();
    return match;
  };

  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai)( freitinhas)?$/.test(original))
    return { kind: "hello" };
  if (/^(muito )?(obrigad[oa]|valeu)( freitinhas)?$/.test(original)) return { kind: "thanks" };
  if (
    /^(ajuda|me ajuda|(o que|como) (voce )?(pode|sabe|consegue) (fazer|ajudar|me ajudar))$/.test(
      original,
    )
  )
    return { kind: "help" };
  if (
    !has(/\b(quanto|qual|quais)\b/) &&
    has(
      /\b(transferir|transfira|transfere|pagar|pague|pix|investir|invista|enviar|envie|cancelar|cancele|bloquear|bloqueie|aumentar|contratar|sacar|depositar)\b/,
    )
  )
    return { kind: "action" };
  if (
    has(
      /\b(vou|vai|irei|previsao|previsoes|prever|projecao|proxim[oa]s?|futur[oa]s?|que vem|amanha|posso|deveria|devo (comprar|investir|gastar|fazer)|recomend\w*|vale a pena|conselhos?|dicas?|economizar|poupar|investimentos?)\b/,
    )
  )
    return { kind: "forecast" };

  // Conversão: só com a cotação declarada pela própria pessoa.
  let rate: number | undefined;
  if (has(/\b(reais|brl|converter|converta|conversao|cotacao|cambio)\b/)) {
    const match = take(
      /\b(?:cotacao|cambio|taxa)(?: (?:de|a|em|do|dolar|reais|e|por|usando))* (\d+(?:\.\d+)?)(?: reais)?(?![\d.])/,
    );
    const value = Number(match?.[1] ?? 0);
    if (!(value > 0 && value < 1000)) return { kind: "rate" };
    rate = value;
  }

  // Período
  const refYear = Number(referenceDate.slice(0, 4));
  const refMonth = Number(referenceDate.slice(5, 7));
  const months: Period[] = [];
  let period: Period | undefined;
  let match: RegExpMatchArray | null;

  if (
    has(/\b(desde|a partir|semana passada|trimestre|semestre|ano passado)\b/) ||
    has(/\bate (?!agora|hoje)/)
  )
    return { kind: "range" };

  const toDay = (day: number, month: number, year: number) => {
    if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate())
      return undefined;
    return dayPeriod(`${year}-${pad(month)}-${pad(day)}`);
  };
  if ((match = take(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/))) {
    period = toDay(Number(match[1]), Number(match[2]), Number(match[3] ?? refYear));
    if (!period) return { kind: "range" };
  } else if (
    (match = take(new RegExp(`\\b(\\d{1,2}) de (${MONTHS.join("|")})(?: de (20\\d\\d))?\\b`)))
  ) {
    period = toDay(
      Number(match[1]),
      MONTHS.indexOf(match[2] ?? "") + 1,
      Number(match[3] ?? refYear),
    );
    if (!period) return { kind: "range" };
  } else if ((match = take(/\bultimos (\d{1,3}) dias\b/))) {
    const days = Number(match[1]);
    if (days < 1) return { kind: "range" };
    period = {
      start: shiftDays(referenceDate, 1 - days),
      end: referenceDate,
      label: `últimos ${days} dias até ${referenceDate.split("-").reverse().join("/")}`,
    };
  } else if (take(/\b(esta|essa|nesta|nessa|ultima) semana\b/)) {
    period = {
      start: shiftDays(referenceDate, -6),
      end: referenceDate,
      label: `últimos 7 dias até ${referenceDate.split("-").reverse().join("/")}`,
    };
  } else if (take(/\bontem\b/)) {
    period = dayPeriod(shiftDays(referenceDate, -1));
  } else if (/\bhoje\b/.test(rest) && !/\bate hoje\b/.test(rest)) {
    take(/\bhoje\b/);
    period = dayPeriod(referenceDate);
  } else {
    while ((match = take(new RegExp(`\\b(${MONTHS.join("|")})(?: (?:de )?(20\\d\\d))?\\b`))))
      months.push(monthPeriod(Number(match[2] ?? refYear), MONTHS.indexOf(match[1] ?? "") + 1));
    if (take(/\b(mes passado|ultimo mes|mes anterior)\b/)) {
      const previousMonth = new Date(Date.UTC(refYear, refMonth - 2, 1));
      months.push(monthPeriod(previousMonth.getUTCFullYear(), previousMonth.getUTCMonth() + 1));
    }
    if (take(/\b((este|esse|neste|nesse|deste|desse|do|no) mes|mes atual)\b/))
      months.push(monthPeriod(refYear, refMonth));
    if (!months.length) {
      const year =
        take(/\b20\d\d\b/)?.[0] ?? (take(/\b(este|esse|neste|nesse) ano\b/) ? refYear : undefined);
      if (year) period = { start: `${year}-01-01`, end: `${year}-12-31`, label: String(year) };
    }
    if (months.length === 1) period = months[0];
  }
  // Um segundo período que sobrou não pode ser ignorado.
  if (
    /\b(\d{1,2}\/\d{1,2}|20\d\d|ontem|mes|meses|semanas?|dias?|anos?|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/.test(
      rest,
    )
  )
    return { kind: "range" };

  const count = take(/\b(?:ultim[ao]s|maiores) (\d{1,2})\b|\b(\d{1,2}) (?=ultim|maior|transac)/);
  const single = has(
    /\b(ultim[ao]|maior) (transacao|movimentacao|compra|gasto|despesa|lancamento|transferencia|pagamento|saida)\b/,
  );
  const limit = Number(count?.[1] ?? count?.[2] ?? 0) || (single ? 1 : undefined);

  // "contas da casa" é categoria; não pode virar o pedido de listar contas.
  let category = CATEGORIES.find(([re]) => take(re))?.[1];
  let intent = INTENTS.find(([re]) => re.test(original))?.[1];
  if (intent === "accounts" && category) intent = undefined;
  const transferToSavings = has(/\bpara (a |minha )?(conta )?poupanca\b/);
  let accountIds = ACCOUNTS.filter(([re]) => take(re)).map(([, id]) => id);
  // Fatura é sempre do cartão; sem isso, o empréstimo entraria no valor.
  if (has(/\bfatura\b/) && !accountIds.length) accountIds = ["card"];
  const pendingOnly = has(/\bpendentes?\b/);

  const wantsCompare = has(/\b(compar\w*|diferenca|versus|vs)\b/);
  if (wantsCompare || months.length > 1) {
    if (months.length > 2 || (intent && intent !== "spending")) return { kind: "range" };
    if (period && !months.length) return { kind: "range" };
    intent = "compare";
  } else if (has(/\bentre\b/)) return { kind: "range" };

  const terms = rest.split(" ").filter((word) => word && !FILLER.has(word));
  const termLabels = terms.map(
    (term) => text.split(/[^\p{L}\p{N}]+/u).find((word) => normalize(word) === term) ?? term,
  );
  let outflow = false;
  const onlyDebtAccounts = accountIds.every((id) => id === "card" || id === "loan");
  if (has(/\btransferi(mos)?\b/)) {
    intent = "transactions";
    category = "TRANSFER";
    outflow = true;
    if (transferToSavings) {
      accountIds = accountIds.filter((id) => id !== "savings");
      terms.push("poupanca");
      termLabels.push("poupança");
    }
  } else if (
    !category &&
    !terms.length &&
    onlyDebtAccounts &&
    (has(/\bpagamentos?\b/) ||
      (has(/\b(paguei|pagamos)\b/) && (accountIds.length || has(/\bdividas?\b/))))
  ) {
    // O pagamento sai da conta corrente; cartão ou empréstimo aparece no nome da transação.
    intent = "transactions";
    category = "DEBT_PAYMENT";
    outflow = true;
    if (accountIds.length === 1) {
      const card = accountIds[0] === "card";
      terms.push(card ? "cartao" : "emprestimo");
      termLabels.push(card ? "cartão" : "empréstimo");
    }
    accountIds = [];
  } else if (has(/\b(paguei|pagamos)\b/)) intent = "spending";
  else if (!intent && has(/\bsaidas?\b/)) intent = "transactions";
  if (intent === "transactions" && has(/\bsaidas?\b/)) outflow = true;
  if (has(/\bultim[ao]s? (\d+ )?(gastos?|despesas?)\b/)) intent = "transactions";
  const purchases =
    intent === "transactions" && !outflow && has(/\b(compras?|gastos?|despesas?)\b/);

  // Estes termos definem a consulta e também filtram pelo nome da transação.
  if (intent === "income" && has(/\bsalario\b/) && !terms.includes("salario")) {
    terms.push("salario");
    termLabels.push("salário");
  }
  if (intent === "transactions" && has(/\btransferencias?\b/)) {
    const index = terms.findIndex((term) => term.startsWith("transferencia"));
    if (index >= 0) terms[index] = "transferencia";
  }
  if (intent === "transactions" && has(/\breembolsos?\b/)) {
    const index = terms.findIndex((term) => term.startsWith("reembolso"));
    if (index >= 0) terms[index] = "reembolso";
  }

  const filters: Omit<Query, "intent"> = {
    ...(period && { period }),
    ...(months.length && { months }),
    ...(category && { category }),
    ...(accountIds.length && { accountIds }),
    ...(terms.length && { terms, termLabels }),
    ...(outflow && { outflow }),
    ...(purchases && { purchases }),
    ...(pendingOnly && { pendingOnly }),
    ...(has(/\bmaior(es)?\b/) && { largest: true }),
    ...(limit && { limit }),
    ...(rate && { rate }),
  };

  // Continuação, como "e em novembro?" ou "e com transporte?"
  const followUp = /^e\b/.test(original) || (!intent && rate !== undefined);
  if (previous && followUp && (!intent || intent === "accounts") && Object.keys(filters).length) {
    const base = { ...previous };
    if (category || terms.length) {
      delete base.category;
      delete base.terms;
      delete base.termLabels;
    }
    if (period || months.length) delete base.months;
    if (base.intent === "compare" && period) base.intent = "spending";
    return { kind: "query", query: { ...base, ...filters } };
  }
  if (!intent && category) intent = "spending";
  if (!intent && rate) intent = "balances";
  if (!intent && accountIds.length) intent = "balances";
  if (!intent) return { kind: "unknown" };
  return { kind: "query", query: { intent, ...filters } };
}
