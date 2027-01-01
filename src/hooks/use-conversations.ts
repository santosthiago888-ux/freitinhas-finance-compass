import { useCallback, useEffect, useRef, useState } from "react";
import { demoData } from "@/lib/finance/demo-data";
import { respond, type Reply } from "@/lib/finance/respond";

export interface Turn {
  id: string;
  question: string;
  reply: Reply;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: number;
  turns: Turn[];
}

interface Stored {
  conversations: Conversation[];
  activeId: string | null;
}

// Etapa 1: o histórico fica neste navegador. Mude a versão se o formato de Turn mudar.
const KEY = "freitas:conversas:v1";
const EMPTY: Stored = { conversations: [], activeId: null };

function read(): Stored {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null") as Stored | null;
    return value && Array.isArray(value.conversations) ? value : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function useConversations() {
  const [state, setState] = useState<Stored>(EMPTY);
  const [ready, setReady] = useState(false);

  const fromOtherTab = useRef(false);

  useEffect(() => {
    setState(read());
    setReady(true);
    // Sem isto, duas abas abertas apagariam as conversas uma da outra.
    const sync = (event: StorageEvent) => {
      if (event.key !== KEY) return;
      fromOtherTab.current = true;
      setState((current) => ({ ...current, conversations: read().conversations }));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (fromOtherTab.current) {
      fromOtherTab.current = false;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Sem espaço ou armazenamento bloqueado: a conversa continua só nesta aba.
    }
  }, [ready, state]);

  const active = state.conversations.find((item) => item.id === state.activeId) ?? null;

  const send = useCallback((question: string) => {
    const turnId = crypto.randomUUID();
    const newId = crypto.randomUUID();
    const now = Date.now();
    setState((current) => {
      const existing = current.conversations.find((item) => item.id === current.activeId);
      const turn: Turn = {
        id: turnId,
        question,
        reply: respond(question, demoData, existing?.turns.at(-1)?.reply.query),
      };
      const updated: Conversation = existing
        ? { ...existing, updatedAt: now, turns: [...existing.turns, turn] }
        : { id: newId, title: question, updatedAt: now, turns: [turn] };
      return {
        activeId: updated.id,
        conversations: [updated, ...current.conversations.filter((i) => i.id !== updated.id)],
      };
    });
  }, []);

  const open = useCallback(
    (id: string | null) => setState((current) => ({ ...current, activeId: id })),
    [],
  );

  return { ready, conversations: state.conversations, active, send, open };
}
