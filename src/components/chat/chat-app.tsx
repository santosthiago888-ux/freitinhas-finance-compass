import { Menu, MessageSquarePlus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useConversations } from "@/hooks/use-conversations";
import { GREETING, INITIAL_SUGGESTIONS } from "@/lib/finance/respond";
import { Composer } from "./composer";
import { History } from "./history";
import { DemoBadge, Monogram } from "./monogram";
import { ReplyBlocks } from "./reply-blocks";

function Suggestions({
  items,
  ready,
  onSend,
}: {
  items: string[];
  ready: boolean;
  onSend: (text: string) => void;
}) {
  return (
    <div role="group" aria-label="Sugestões de perguntas" className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Button
          key={item}
          variant="outline"
          disabled={!ready}
          onClick={() => onSend(item)}
          className="h-auto min-h-11 whitespace-normal rounded-2xl border-primary/25 bg-card px-4 py-2 text-left text-primary shadow-none focus-visible:ring-2"
        >
          {item}
        </Button>
      ))}
    </div>
  );
}

const AssistantMessage = ({ children }: { children: ReactNode }) => (
  <article
    aria-label="Freitinhas"
    className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-4"
  >
    <div className="flex items-center gap-2 sm:items-start">
      <Monogram className="size-8 sm:size-9" />
      <span className="text-sm font-bold text-primary sm:hidden">Freitinhas</span>
    </div>
    <div className="min-w-0 space-y-4 sm:pt-1.5">{children}</div>
  </article>
);

export function ChatApp() {
  const { ready, conversations, active, send, open } = useConversations();
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const lastQuestion = useRef<HTMLDivElement>(null);
  const turns = active?.turns ?? [];
  const lastId = turns.at(-1)?.id;

  // Leva a pergunta mais recente ao topo para a resposta ser lida do começo.
  useEffect(() => {
    // Rola só a conversa: scrollIntoView também moveria o cabeçalho com o aviso de demonstração.
    logRef.current?.scrollTo({ top: lastId ? (lastQuestion.current?.offsetTop ?? 0) - 16 : 0 });
  }, [lastId]);

  const handleOpen = (id: string | null) => {
    open(id);
    setMenuOpen(false);
    if (id === null) requestAnimationFrame(() => inputRef.current?.focus());
  };
  const history = (
    <History
      conversations={conversations}
      activeId={active?.id}
      ready={ready}
      onOpen={handleOpen}
    />
  );

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden w-72 shrink-0 md:block">{history}</aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b bg-card px-3 py-2.5 sm:px-6 md:min-h-16">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                className="size-11 p-0 md:hidden"
                aria-label="Abrir conversas"
              >
                <Menu aria-hidden="true" className="size-5!" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="flex w-[85%] flex-col gap-0 border-0 bg-sidebar p-0 text-sidebar-foreground [&>button]:top-3 [&>button]:right-3 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center"
            >
              <SheetTitle className="sr-only">Conversas</SheetTitle>
              <SheetDescription className="sr-only">
                Abra uma conversa anterior ou comece uma nova.
              </SheetDescription>
              <div className="min-h-0 flex-1">{history}</div>
              <DemoBadge className="m-4" />
            </SheetContent>
          </Sheet>
          <h1 className="min-w-0 flex-1 text-lg font-bold text-primary">
            <span className="md:hidden">Freitas</span>
            <span className="hidden md:inline">Freitinhas</span>
          </h1>
          <Button
            variant="ghost"
            disabled={!ready}
            onClick={() => handleOpen(null)}
            aria-label="Nova conversa"
            className="size-11 p-0 md:hidden"
          >
            <MessageSquarePlus aria-hidden="true" className="size-5!" />
          </Button>
          <DemoBadge className="order-last w-full sm:order-none sm:w-auto" />
        </header>

        <main ref={logRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div
            role="log"
            aria-live="polite"
            className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6 sm:px-6 sm:py-10"
          >
            <AssistantMessage>
              <p
                className={
                  turns.length
                    ? "text-pretty"
                    : "max-w-[24ch] text-2xl leading-snug font-semibold text-balance text-primary sm:text-3xl sm:leading-snug"
                }
              >
                {GREETING}
              </p>
              {!turns.length && (
                <Suggestions items={INITIAL_SUGGESTIONS} ready={ready} onSend={send} />
              )}
            </AssistantMessage>
            {turns.map((turn) => {
              const last = turn.id === lastId;
              return (
                <div key={turn.id} ref={last ? lastQuestion : undefined} className="space-y-6">
                  <div className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 wrap-anywhere whitespace-pre-wrap text-primary-foreground">
                      <span className="sr-only">Você: </span>
                      {turn.question}
                    </p>
                  </div>
                  <AssistantMessage>
                    <ReplyBlocks reply={turn.reply} />
                    {last && (
                      <Suggestions items={turn.reply.suggestions} ready={ready} onSend={send} />
                    )}
                  </AssistantMessage>
                </div>
              );
            })}
          </div>
        </main>

        <footer className="border-t bg-background px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <Composer ready={ready} onSend={send} inputRef={inputRef} />
        </footer>
      </div>
    </div>
  );
}
