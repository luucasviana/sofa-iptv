"use client";

import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Carregado } from "@/components/demonstracao/carregado";
import { EntrarComo } from "@/components/demonstracao/entrar-como";
import { BotaoLink } from "@/components/ui/botao";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { type Quem, quem_sou } from "@/lib/dados";
import { useDados } from "@/lib/dados/use-dados";
import { useMemoria, useNoNavegador } from "@/lib/demonstracao/use-memoria";

const NEGADO = {
  dono: "Esta parte é só do dono do app",
  parceiro: "Esta parte é só dos parceiros",
};

/**
 * Mostra o painel só para quem é dele. É conforto, não segurança: quem protege os dados são as regras
 * de acesso do banco, que recusam cada consulta de quem não pode.
 */
export function Acesso({
  de,
  espera,
  children,
}: {
  de: NonNullable<Quem>;
  espera: ReactNode;
  children: ReactNode;
}) {
  const { usuario } = useMemoria();
  const noNavegador = useNoNavegador();
  const consulta = useDados(noNavegador ? `quem:${usuario}` : null, quem_sou);
  // Trocou de usuário: o painel de um não aparece enquanto o banco responde sobre o outro.
  const atual = consulta.carregando ? { ...consulta, dados: undefined } : consulta;
  return (
    <Carregado consulta={atual} espera={espera}>
      {(quem) =>
        quem === de ? (
          children
        ) : (
          <main className="mx-auto max-w-md px-4 py-16">
            <h1 className="sr-only">Acesso ao painel</h1>
            <EstadoVazio
              icone={Lock}
              titulo={quem ? NEGADO[de] : "Entre para ver o painel"}
              acao={
                <div className="mt-2 flex flex-col gap-3">
                  <EntrarComo
                    variante="principal"
                    quem={de === "dono" ? "dono" : { cupom: "ABC123" }}
                  >
                    Entrar como {de}
                  </EntrarComo>
                  <BotaoLink href="/entrar">Entrar com celular e senha</BotaoLink>
                </div>
              }
            >
              {quem
                ? "O seu acesso não abre esta página, e o banco recusa qualquer consulta dela."
                : "Na demonstração dá para entrar com um toque, sem senha."}
            </EstadoVazio>
          </main>
        )
      }
    </Carregado>
  );
}
