"use client";

import { ChevronRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Titulo } from "@/components/cliente/moldura";
import { ligarTv } from "@/components/cliente/tv";
import { Recusado } from "@/components/demonstracao/carregado";
import { Botao } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Nota } from "@/components/ui/nota";
import { situacao_tv, type Tv } from "@/lib/dados";
import { useAcao } from "@/lib/dados/use-dados";
import { guardar } from "@/lib/demonstracao/memoria";
import { digitarCodigo } from "@/lib/formatos";

const COMPLETO = 17;

/** Código e chave que aparecem na TV. É o que dá acesso a ela, sem criar conta. */
export function FormCodigo({
  inicial,
  aoAchar,
}: {
  inicial: Tv | null;
  aoAchar: (tv: Tv) => void;
}) {
  const [codigo, setCodigo] = useState(inicial?.codigo ?? "");
  const [chave, setChave] = useState(inicial?.chave ?? "");
  const [falta, setFalta] = useState<{ codigo?: string; chave?: string }>({});
  const [{ fazendo, erro, limpar }, conferir] = useAcao(async () => {
    const tv = { codigo, chave };
    await situacao_tv(tv);
    guardar({ tv });
    aoAchar(tv);
  });
  const [{ fazendo: ligando, erro: naoLigou }, preencher] = useAcao(async () => {
    const tv = inicial ?? (await ligarTv());
    setCodigo(tv.codigo);
    setChave(tv.chave);
    setFalta({});
    limpar();
  });

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const novo = {
      codigo:
        codigo.length < COMPLETO
          ? "O código tem 12 letras e números, de A a F e de 0 a 9."
          : undefined,
      chave: chave.length < 6 ? "A chave tem 6 números." : undefined,
    };
    setFalta(novo);
    if (!novo.codigo && !novo.chave) conferir();
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-5">
      <Titulo texto="Use o código e a chave que aparecem na sua TV. Não precisa criar conta.">
        Digite o código da TV
      </Titulo>
      <figure className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
        <div
          aria-hidden="true"
          className="grid h-24 grid-cols-[1fr_1.8fr] gap-2.5 rounded-cartao border-2 border-borda bg-rebaixado p-2.5"
        >
          <span className="flex flex-col gap-1.5">
            <span className="h-2 rounded-pilula bg-borda" />
            <span className="h-2 rounded-pilula bg-borda-suave" />
            <span className="h-2 rounded-pilula bg-borda-suave" />
            <span className="mt-auto h-6 rounded-botao border-2 border-principal bg-principal-fundo" />
          </span>
          <span className="rounded-botao bg-fundo" />
        </div>
        <figcaption className="text-mini text-apoio">
          Na TV, abra Configurações: o código e a chave ficam embaixo do menu.
        </figcaption>
      </figure>
      <Nota>
        <p>Nesta demonstração a TV também é de mentira. Ela já tem um código e uma chave.</p>
        <Botao
          variante="discreto"
          className="-ml-3 px-3"
          disabled={ligando}
          onClick={() => preencher()}
        >
          Preencher com a TV da demonstração
        </Botao>
      </Nota>
      <Recusado erro={naoLigou} />
      <Campo
        rotulo="Código da TV"
        ajuda="12 letras e números. Os dois-pontos entram sozinhos."
        placeholder="0E:10:20:30:40:5D"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="font-semibold"
        value={codigo}
        onChange={(e) => setCodigo(digitarCodigo(e.target.value))}
        erro={falta.codigo}
      />
      <Campo
        rotulo="Chave"
        ajuda="6 números."
        placeholder="000000"
        inputMode="numeric"
        autoComplete="off"
        className="font-semibold"
        value={chave}
        onChange={(e) => setChave(e.target.value.replace(/\D/g, "").slice(0, 6))}
        erro={falta.chave}
      />
      <Recusado erro={erro} />
      <Botao type="submit" variante="principal" grande disabled={fazendo}>
        {fazendo ? "Conferindo" : "Continuar"}
        <ChevronRight aria-hidden="true" className="size-5" />
      </Botao>
      <p className="text-center text-mini text-discreto">
        No app de verdade é mais rápido: basta apontar a câmera do celular para o código que aparece
        na TV.
      </p>
    </form>
  );
}
