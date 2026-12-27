import { classes } from "@/lib/classes";
import { iniciais } from "@/lib/formatos";

/** Iniciais num círculo. O nome sempre aparece escrito ao lado. */
export function Avatar({ nome, destaque }: { nome: string; destaque?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={classes(
        "flex shrink-0 items-center justify-center rounded-pilula font-bold",
        destaque
          ? "size-12 bg-principal-fundo text-corpo text-forte"
          : "size-9 bg-borda-suave text-mini text-texto",
      )}
    >
      {iniciais(nome)}
    </span>
  );
}
