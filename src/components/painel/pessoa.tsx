import { Avatar } from "@/components/ui/avatar";
import type { Parceiro } from "@/lib/dados";

/** Parceiro com o cupom e quanto ele vale para cada lado. */
export const Pessoa = ({
  nome,
  cupom,
  desconto_pct,
  bonus_pct,
}: Pick<Parceiro, "nome" | "cupom" | "desconto_pct" | "bonus_pct">) => (
  <div className="flex min-w-0 flex-1 items-center gap-3.5">
    <Avatar destaque nome={nome} />
    <div className="min-w-0">
      <p className="text-secao font-semibold break-words text-forte">{nome}</p>
      <p className="text-corpo">
        <strong className="mr-2 rounded-botao bg-rebaixado px-2 py-0.5 font-mono text-forte">
          {cupom}
        </strong>
        {desconto_pct}% de desconto · {bonus_pct}% de bônus
      </p>
    </div>
  </div>
);
