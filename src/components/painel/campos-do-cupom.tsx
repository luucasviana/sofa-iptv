"use client";

import { Campo } from "@/components/ui/campo";
import { Interruptor } from "@/components/ui/interruptor";
import { Nota } from "@/components/ui/nota";
import type { PlanoDoPainel } from "@/lib/dados";
import { Recusa } from "@/lib/dados";
import { reais } from "@/lib/formatos";

export type Condicoes = { desconto: string; bonus: string; ativo: boolean };

const soNumeros = (texto: string) => texto.replace(/\D/g, "").slice(0, 2);

/** Só manda para o banco número inteiro; o limite de 0 a 90 é ele quem confere. */
export function lerCondicoes({ desconto, bonus, ativo }: Condicoes) {
  if (!desconto || !bonus) throw new Recusa("", "Preencha o desconto e o bônus. Pode ser 0.");
  return { desconto_pct: Number(desconto), bonus_pct: Number(bonus), cupom_ativo: ativo };
}

/** Desconto, bônus e o exemplo da conta no plano Anual. Serve para cadastrar e para editar. */
export function CamposDoCupom({
  valor,
  aoMudar,
  planos,
}: {
  valor: Condicoes;
  aoMudar: (novo: Condicoes) => void;
  planos: PlanoDoPainel[];
}) {
  const anual = planos.find((p) => p.codigo === "anual") ?? planos[0];
  const paga = anual
    ? anual.preco_centavos - Math.round((anual.preco_centavos * Number(valor.desconto)) / 100)
    : 0;
  const ganha = Math.round((paga * Number(valor.bonus)) / 100);
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <Campo
          rotulo="Desconto do cliente"
          ajuda="Quanto o cliente economiza."
          inputMode="numeric"
          depois="%"
          value={valor.desconto}
          onChange={(e) => aoMudar({ ...valor, desconto: soNumeros(e.target.value) })}
        />
        <Campo
          rotulo="Bônus do parceiro"
          ajuda="Sobre o valor que o cliente pagou."
          inputMode="numeric"
          depois="%"
          value={valor.bonus}
          onChange={(e) => aoMudar({ ...valor, bonus: soNumeros(e.target.value) })}
        />
      </div>
      {anual && (
        <Nota destaque>
          Exemplo no plano {anual.nome} ({reais(anual.preco_centavos)}): o cliente paga{" "}
          <strong className="text-forte">{reais(paga)}</strong>, o parceiro ganha{" "}
          <strong className="text-forte">{reais(ganha)}</strong> e você fica com{" "}
          <strong className="text-forte">{reais(paga - ganha)}</strong>.
        </Nota>
      )}
      <Interruptor
        rotulo="Cupom ativo"
        detalhe="Desligue para pausar o cupom sem apagar o parceiro."
        ligado={valor.ativo}
        aoMudar={(ativo) => aoMudar({ ...valor, ativo })}
      />
    </>
  );
}
