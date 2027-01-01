import { ArrowDownLeft, ArrowUpRight, Info } from "lucide-react";
import type { ReactNode } from "react";
import { formatDate, MISSING, money } from "@/lib/finance/format";
import type { AccountSection, Block, Reply } from "@/lib/finance/respond";
import type { Account } from "@/lib/finance/types";
import { cn } from "@/lib/utils";

function Amount({
  value,
  currency = "USD",
  rate,
  sign = "",
  className,
}: {
  value: number | null;
  currency?: string | null;
  rate: number | undefined;
  sign?: string;
  className?: string;
}) {
  const missing = value === null || currency === null;
  return (
    <span className={cn("block text-right tabular-nums", className)}>
      <span
        className={cn("block whitespace-nowrap", missing && "font-normal text-muted-foreground")}
      >
        {!missing && sign}
        {money(value, currency)}
      </span>
      {rate && !missing && currency === "USD" ? (
        <span className="block whitespace-nowrap text-xs font-normal text-muted-foreground">
          ≈ {sign}
          {money(value * rate, "BRL")}
        </span>
      ) : null}
    </span>
  );
}

function Panel({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-start justify-between gap-4 px-4 pt-4 pb-2 sm:px-5">
        <h3 className="text-sm font-bold text-primary">{title}</h3>
        {aside}
      </div>
      <div className="divide-y px-4 pb-1 sm:px-5">{children}</div>
    </section>
  );
}

const AccountName = ({ account }: { account: Account }) => (
  <div className="min-w-0">
    <p className="font-semibold">{account.name}</p>
    <p className="text-sm text-muted-foreground">Final: {account.mask ?? MISSING.toLowerCase()}</p>
  </div>
);

const SECTIONS: Record<
  AccountSection,
  {
    title: string;
    types: Account["type"][];
    fields: [string, "current" | "available" | "limit"][];
  }
> = {
  cash: {
    title: "Seu dinheiro",
    types: ["depository"],
    fields: [
      ["Saldo atual", "current"],
      ["Disponível", "available"],
    ],
  },
  debt: { title: "Dívidas", types: ["credit", "loan"], fields: [["Valor devido", "current"]] },
  limit: {
    title: "Limites de crédito",
    types: ["credit"],
    fields: [
      ["Limite total", "limit"],
      ["Limite disponível", "available"],
    ],
  },
};

function BlockView({ block, rate }: { block: Block; rate: number | undefined }) {
  switch (block.type) {
    case "text":
      return <p className="max-w-[65ch] text-pretty">{block.text}</p>;
    case "note":
      return (
        <p className="flex max-w-[70ch] gap-2 text-sm text-muted-foreground">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {block.text}
        </p>
      );
    case "accounts":
      return (
        <Panel title="Suas contas">
          {block.accounts.map((account) => (
            <div key={account.id} className="flex items-start justify-between gap-4 py-3">
              <AccountName account={account} />
              <div className="shrink-0 text-right text-sm">
                <p>{account.typeLabel}</p>
                <p className="text-muted-foreground">Moeda: {account.currency ?? MISSING}</p>
              </div>
            </div>
          ))}
        </Panel>
      );
    case "balances":
      return block.sections.map((key) => {
        const section = SECTIONS[key];
        return (
          <Panel key={key} title={section.title}>
            {block.accounts
              .filter((account) => section.types.includes(account.type))
              .map((account) => (
                <div
                  key={account.id}
                  className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6"
                >
                  <AccountName account={account} />
                  <dl className="grid grid-cols-2 gap-4 sm:flex sm:gap-6">
                    {section.fields.map(([label, field]) => (
                      <div key={field} className="sm:min-w-32 sm:text-right">
                        <dt className="text-sm text-muted-foreground">{label}</dt>
                        <dd>
                          <Amount
                            value={account[field]}
                            currency={account.currency}
                            rate={rate}
                            className="text-left font-semibold sm:text-right"
                          />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
          </Panel>
        );
      });
    case "figures":
      return (
        <Panel title={block.title}>
          {block.rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="first-letter:uppercase">{row.label}</p>
                {row.hint && <p className="text-sm text-muted-foreground">{row.hint}</p>}
              </div>
              <Amount value={row.value} rate={rate} className="font-semibold" />
            </div>
          ))}
        </Panel>
      );
    case "transactions":
      return (
        <Panel
          title={block.title}
          aside={
            block.total !== undefined && (
              <Amount value={block.total} rate={rate} className="text-sm font-bold" />
            )
          }
        >
          {block.items.map((item) => {
            const incoming = item.amount < 0;
            const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
            return (
              <div
                key={item.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3"
              >
                <Icon
                  aria-hidden="true"
                  className={cn("mt-1 size-4", incoming ? "text-primary" : "text-muted-foreground")}
                />
                <div className="min-w-0">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(item.date)} · {item.detail}
                  </p>
                </div>
                <div>
                  <Amount
                    value={Math.abs(item.amount)}
                    currency={item.currency}
                    rate={rate}
                    sign={incoming ? "+ " : "− "}
                    className={cn("font-semibold", incoming && "text-primary")}
                  />
                  <p className="text-right text-xs text-muted-foreground">
                    {incoming ? "Entrada" : "Saída"}
                  </p>
                </div>
              </div>
            );
          })}
        </Panel>
      );
  }
}

export function ReplyBlocks({ reply }: { reply: Reply }) {
  return (
    <div className="space-y-3">
      {reply.blocks.map((block, index) => (
        <BlockView key={index} block={block} rate={reply.rate} />
      ))}
    </div>
  );
}
