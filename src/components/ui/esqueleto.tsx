import { classes } from "@/lib/classes";

/** Marca o lugar do conteúdo que ainda está carregando. */
export function Esqueleto({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={classes("block animate-pulse rounded-cartao bg-borda-suave", className)}
    />
  );
}
