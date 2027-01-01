import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Conversation } from "@/hooks/use-conversations";
import { cn } from "@/lib/utils";
import { Monogram } from "./monogram";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function History({
  conversations,
  activeId,
  ready,
  onOpen,
}: {
  conversations: Conversation[];
  activeId: string | undefined;
  ready: boolean;
  onOpen: (id: string | null) => void;
}) {
  return (
    <div className="flex h-full flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground">
      <div className="flex items-center gap-3 px-1 pt-1">
        <Monogram inverted />
        <span className="text-xl font-bold">Freitas</span>
      </div>
      <Button
        disabled={!ready}
        onClick={() => onOpen(null)}
        className="h-11 justify-start rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-none hover:bg-sidebar-primary/90 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <MessageSquarePlus aria-hidden="true" />
        Nova conversa
      </Button>
      <nav
        aria-label="Histórico de conversas"
        className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1"
      >
        <h2 className="mb-2 px-2 text-sm text-sidebar-foreground/75">Conversas</h2>
        {ready && !conversations.length && (
          <p className="px-2 text-sm text-sidebar-foreground/75">
            Suas conversas vão aparecer aqui, guardadas só neste navegador.
          </p>
        )}
        <ul className="space-y-1">
          {conversations.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === activeId ? "true" : undefined}
                onClick={() => onOpen(item.id)}
                className={cn(
                  "w-full cursor-pointer rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-ring",
                  item.id === activeId && "bg-sidebar-accent",
                )}
              >
                <span className="block truncate text-sm font-medium">{item.title}</span>
                <span className="block text-xs text-sidebar-foreground/75">
                  {dateFormat.format(item.updatedAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
