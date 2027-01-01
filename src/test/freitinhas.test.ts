import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/finance/demo-data";
import { money } from "@/lib/finance/format";
import type { Query } from "@/lib/finance/parse";
import { INITIAL_SUGGESTIONS, respond } from "@/lib/finance/respond";

const ask = (message: string, previous?: Query) => respond(message, demoData, previous);
const words = (message: string, previous?: Query) =>
  JSON.stringify(ask(message, previous)).replace(/\u00a0/g, " ");

describe("Freitinhas", () => {
  it("formata dólar como US$ 110,00 e mostra ausência como Não informado", () => {
    expect(money(110).replace(/\u00a0/g, " ")).toBe("US$ 110,00");
    expect(money(null)).toBe("Não informado");
  });

  it("toda sugestão oferecida recebe uma resposta com dados", () => {
    const queue = [...INITIAL_SUGGESTIONS, "xyz", "previsão do próximo mês", "gastos desde maio"];
    const seen = new Set(queue);
    for (const message of queue) {
      const reply = ask(message);
      if (queue.indexOf(message) < 5 || queue.indexOf(message) > 7)
        expect(reply.query, message).toBeDefined();
      for (const next of reply.suggestions)
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
    }
  });

  it("separa dinheiro, dívidas e limites", () => {
    const reply = words("Consultar meus saldos");
    expect(reply).toContain("US$ 10.586,55 de dinheiro disponível");
    expect(reply).toContain("dívidas somam US$ 7.725,60");
  });

  it("separa alimentação confirmada e pendente", () => {
    const reply = words("Quanto gastei com alimentação?");
    expect(reply).toContain("foi de US$ 273,95");
    expect(reply).toContain("mais US$ 91,65 em 2 transações pendentes");
  });

  it("não conta transferências nem pagamento de dívida como consumo", () => {
    // 1200 + 273,95 + 141,60 + 45 + 94,90 (compra menos reembolso) + 15,99 + 22
    expect(words("Quanto gastei em dezembro?")).toContain("foi de US$ 1.793,44");
    expect(words("Resumir minhas movimentações")).toContain("entraram US$ 3.200,00 de renda");
  });

  it("só converte com cotação declarada", () => {
    expect(ask("Meus saldos em reais").rate).toBeUndefined();
    expect(ask("Converter US$ 100 para reais").query).toBeUndefined();
    expect(ask("Consultar meus saldos em reais com cotação 5,40").rate).toBe(5.4);
  });

  it.each([
    "Quanto gastei com viagens?",
    "Quanto gastei sem alimentação?",
    "Transações acima de 100",
    "Quanto gastei em março?",
    "Quanto vou gastar no mês que vem?",
    "Transferir 100 para Ana",
    "Qual era meu saldo em novembro?",
    "Gastos entre 1 de dezembro e 10 de dezembro",
    "Quem ganhou o jogo?",
  ])("explica a limitação: %s", (message) => {
    const reply = ask(message);
    expect(reply.query).toBeUndefined();
    expect(reply.blocks).toHaveLength(1);
    expect(reply.suggestions.length).toBeGreaterThan(0);
  });

  it("entende continuação e estabelecimento", () => {
    const first = ask("Quanto gastei com alimentação?");
    expect(words("E em novembro?", first.query)).toContain("foi de US$ 134,90");
    expect(words("Quanto gastei no supermercado?")).toContain("foi de US$ 199,95");
    expect(words("Quanto recebi de salário em novembro?")).toContain("US$ 3.200,00");
  });

  it("última e maior, no singular, trazem um só item", () => {
    for (const q of [
      "Qual foi minha última transação?",
      "Minha última compra",
      "Meu maior gasto",
    ]) {
      const lists = ask(q).blocks.filter((block) => block.type === "transactions");
      expect(
        lists.flatMap((block) => block.items),
        q,
      ).toHaveLength(1);
    }
  });

  it("fatura considera só o cartão", () => {
    expect(words("Qual o valor da fatura?")).toContain("é de US$ 1.245,60");
  });

  it("pagamentos e transferências enviadas contam uma vez e não são consumo", () => {
    expect(words("Quanto paguei no cartão em dezembro?")).toContain("pagou US$ 580,00");
    expect(words("Quanto transferi em dezembro?")).toContain("transferiu US$ 350,00");
    expect(words("Quanto transferi para Ana?")).toContain("transferiu US$ 50,00");
    expect(words("Quanto paguei de aluguel?")).toContain("foi de US$ 1.200,00");
  });

  it("os saldos disponíveis batem com as transações pendentes", () => {
    for (const id of ["checking", "card"]) {
      const account = demoData.accounts.find((a) => a.id === id)!;
      const pending = demoData.transactions
        .filter((tx) => tx.accountId === id && tx.pending)
        .reduce((total, tx) => total + tx.amount, 0);
      const before = id === "card" ? account.limit! - account.current! : account.current!;
      expect(before - pending).toBeCloseTo(account.available!, 2);
    }
  });
});
