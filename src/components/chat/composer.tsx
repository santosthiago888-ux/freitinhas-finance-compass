import { ArrowUp } from "lucide-react";
import { useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";

export function Composer({
  ready,
  onSend,
  inputRef,
}: {
  ready: boolean;
  onSend: (text: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const [value, setValue] = useState("");
  const canSend = ready && value.trim().length > 0;
  const submit = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue("");
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="mx-auto w-full max-w-3xl"
    >
      <div className="flex items-end gap-2 rounded-2xl border border-input bg-card p-2 pl-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/30">
        <label htmlFor="mensagem" className="sr-only">
          Mensagem para o Freitinhas
        </label>
        <textarea
          id="mensagem"
          ref={inputRef}
          rows={1}
          maxLength={500}
          disabled={!ready}
          value={value}
          placeholder="Pergunte sobre suas finanças"
          aria-describedby="dica-mensagem"
          enterKeyHint="send"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit();
          }}
          className="field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-6 outline-hidden placeholder:text-muted-foreground"
        />
        <Button
          type="submit"
          disabled={!canSend}
          aria-label="Enviar mensagem"
          className="size-11 rounded-xl p-0 [&_svg]:size-5"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      </div>
      <p id="dica-mensagem" className="mt-2 text-center text-xs text-muted-foreground">
        <span className="hidden sm:inline">Enter envia, Shift + Enter quebra a linha. </span>
        Dados de 01/11/2026 a 31/12/2026, em USD.
      </p>
    </form>
  );
}
