import { cn } from "@/lib/utils";

export function Monogram({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn("size-9 shrink-0", className)}>
      <rect
        width="40"
        height="40"
        rx="11"
        className={inverted ? "fill-primary-foreground" : "fill-primary"}
      />
      <path
        d="M14 30V17.5A7.5 7.5 0 0 1 21.5 10H28M14 20.5H24"
        fill="none"
        strokeWidth="4.5"
        strokeLinecap="round"
        className={inverted ? "stroke-primary" : "stroke-primary-foreground"}
      />
    </svg>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "rounded-full bg-accent px-3 py-1 text-center text-xs font-semibold text-accent-foreground",
        className,
      )}
    >
      Demonstração · Dados fictícios
    </p>
  );
}
