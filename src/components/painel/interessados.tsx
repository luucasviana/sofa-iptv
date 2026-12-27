"use client";

import { ChevronLeft, Plus, RotateCcw, UserRoundSearch, X } from "lucide-react";
import { useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { BotaoWhatsapp } from "@/components/demonstracao/mensagem-whatsapp";
import { Cabecalho } from "@/components/painel/cabecalho";
import { EsperaDoPainel, usePainel } from "@/components/painel/moldura";
import { Avatar } from "@/components/ui/avatar";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Filtro } from "@/components/ui/filtro";
import { Indicador } from "@/components/ui/indicador";
import { Nota } from "@/components/ui/nota";
import { Paginacao } from "@/components/ui/paginacao";
import { Quadro } from "@/components/ui/quadro";
import { Selo } from "@/components/ui/selo";
import { Tabela } from "@/components/ui/tabela";
import { type Interessado, interessados, mudar_interessado } from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { comoDivulga } from "@/lib/divulga";
import { celular, dataCurta, diaIso, maiuscula, quando, somarDias } from "@/lib/formatos";

const POR_PAGINA = 10;

const SITUACOES = {
  novo: { tom: "info", titulo: "Novo" },
  em_conversa: { tom: "neutro", titulo: "Em conversa" },
  virou_parceiro: { tom: "certo", titulo: "Virou parceiro" },
  descartado: { tom: "neutro", titulo: "Descartado" },
} as const;

const GRUPOS = {
  chamar: { titulo: "Para chamar", quais: ["novo", "em_conversa"], texto: "para chamar" },
  parceiros: { titulo: "Viraram parceiros", quais: ["virou_parceiro"], texto: "parceiros" },
  descartados: { titulo: "Descartados", quais: ["descartado"], texto: "descartados" },
} satisfies Record<string, { titulo: string; quais: Interessado["situacao"][]; texto: string }>;

type Grupo = keyof typeof GRUPOS;

export function Interessados() {
  const { hoje } = usePainel();
  const [grupo, setGrupo] = useState<Grupo>("chamar");
  const [pagina, setPagina] = useState(0);
  const consulta = useDados("interessados", interessados);
  const [{ erro, fazendo }, mudar] = useAcao(mudar_interessado);

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Interessados em ser parceiro"
        texto="Quem preencheu o formulário do site. Chame no WhatsApp, entenda o que a pessoa faz e, se fizer sentido, cadastre como parceiro."
      >
        <BotaoLink href="/painel/parceiros">
          <ChevronLeft aria-hidden="true" className="size-4.5" />
          Parceiros
        </BotaoLink>
      </Cabecalho>
      <Recusado erro={erro} />
      <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
        {(todos) => {
          const contagem = (quais: Interessado["situacao"][]) =>
            todos.filter((i) => quais.includes(i.situacao)).length;
          const linhas = todos.filter((i) =>
            (GRUPOS[grupo].quais as Interessado["situacao"][]).includes(i.situacao),
          );
          // Descartar o último de uma página não pode deixar a tela vazia.
          const ultima = Math.max(0, Math.ceil(linhas.length / POR_PAGINA) - 1);
          const atual = Math.min(pagina, ultima);
          const chegou = (i: Interessado) =>
            diaIso(i.criado_em) >= somarDias(hoje, -1)
              ? maiuscula(quando(i.criado_em, hoje))
              : dataCurta(i.criado_em);
          const acoes = (i: Interessado) => (
            <Acoes
              interessado={i}
              ocupado={fazendo}
              aoMudar={(situacao) => mudar(i.id, situacao)}
            />
          );
          return (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <Indicador rotulo="Novos" valor={`${contagem(["novo"])}`}>
                  Ainda sem contato
                </Indicador>
                <Indicador rotulo="Em conversa" valor={`${contagem(["em_conversa"])}`}>
                  Você já chamou
                </Indicador>
                <Indicador rotulo="Viraram parceiros" valor={`${contagem(["virou_parceiro"])}`}>
                  De {todos.length} que preencheram
                </Indicador>
                <Indicador
                  rotulo="Vieram do site em 30 dias"
                  valor={`${todos.filter((i) => diaIso(i.criado_em) >= somarDias(hoje, -29)).length}`}
                >
                  Formulário Quero ser parceiro
                </Indicador>
              </div>
              <Quadro
                rotulo="Lista de interessados"
                alto={
                  <Filtro
                    rotulo="Situação"
                    valor={grupo}
                    aoMudar={(novo) => {
                      setGrupo(novo);
                      setPagina(0);
                    }}
                    opcoes={(Object.keys(GRUPOS) as Grupo[]).map((valor) => ({
                      valor,
                      titulo: GRUPOS[valor].titulo,
                      contagem: contagem(GRUPOS[valor].quais),
                    }))}
                  />
                }
                rodape={
                  linhas.length > 0 && (
                    <Paginacao
                      pagina={atual}
                      porPagina={POR_PAGINA}
                      total={linhas.length}
                      texto={GRUPOS[grupo].texto}
                      aoMudar={setPagina}
                    />
                  )
                }
              >
                {linhas.length ? (
                  <Tabela
                    legenda="Lista de interessados"
                    linhas={linhas.slice(atual * POR_PAGINA, (atual + 1) * POR_PAGINA)}
                    chave={(i) => i.id}
                    colunas={[
                      { id: "chegou", titulo: "Chegou", celula: chegou },
                      {
                        id: "nome",
                        titulo: "Nome",
                        celula: (i) => (
                          <span className="flex items-center gap-3 font-semibold text-forte">
                            <Avatar nome={i.nome} />
                            {i.nome}
                          </span>
                        ),
                      },
                      {
                        id: "whatsapp",
                        titulo: "WhatsApp",
                        celula: (i) => (
                          <span className="whitespace-nowrap">{celular(i.whatsapp)}</span>
                        ),
                      },
                      {
                        id: "divulga",
                        titulo: "Como divulga",
                        celula: (i) => comoDivulga(i.divulga),
                      },
                      { id: "situacao", titulo: "Situação", celula: Situacao },
                      { id: "acoes", titulo: "Ações", direita: true, celula: acoes },
                    ]}
                    cartao={(i) => (
                      <div className="flex flex-1 flex-col gap-1.5 text-mini text-apoio">
                        <div className="flex items-start gap-3">
                          <Avatar nome={i.nome} />
                          <div className="min-w-0 flex-1">
                            <p className="text-corpo font-semibold break-words text-forte">
                              {i.nome}
                            </p>
                            <p>{celular(i.whatsapp)}</p>
                          </div>
                          {Situacao(i)}
                        </div>
                        <p className="text-texto">{comoDivulga(i.divulga)}</p>
                        <p>Chegou: {chegou(i)}</p>
                        <div className="mt-auto pt-1.5">{acoes(i)}</div>
                      </div>
                    )}
                  />
                ) : (
                  <div className="tabela:p-5">
                    <EstadoVazio
                      icone={UserRoundSearch}
                      titulo={
                        grupo === "chamar" ? "Ninguém esperando contato" : "Ninguém nesta lista"
                      }
                    >
                      Quem preencher o formulário do site aparece em Para chamar.
                    </EstadoVazio>
                  </div>
                )}
              </Quadro>
              <Nota>
                Copiar a mensagem do WhatsApp muda a situação para Em conversa. Cadastrar abre o
                Novo parceiro com o nome e o WhatsApp já preenchidos. Descartar tira a pessoa desta
                lista.
              </Nota>
            </>
          );
        }}
      </Carregado>
    </div>
  );
}

const Situacao = ({ situacao }: Interessado) => (
  <Selo tom={SITUACOES[situacao].tom}>{SITUACOES[situacao].titulo}</Selo>
);

function Acoes({
  interessado: i,
  ocupado,
  aoMudar,
}: {
  interessado: Interessado;
  ocupado: boolean;
  aoMudar: (situacao: "em_conversa" | "descartado") => void;
}) {
  if (i.situacao === "virou_parceiro") {
    return <BotaoLink href="/painel/parceiros">Ver parceiros</BotaoLink>;
  }
  if (i.situacao === "descartado") {
    return (
      <Botao disabled={ocupado} onClick={() => aoMudar("em_conversa")}>
        <RotateCcw aria-hidden="true" className="size-4.5" />
        Trazer de volta
      </Botao>
    );
  }
  return (
    <div className="flex gap-2 tabela:justify-end">
      <BotaoWhatsapp
        className="flex-1 px-2 tabela:flex-none tabela:px-3"
        para={i}
        mensagem={`Olá, ${i.nome.split(" ")[0]}! Vi que você quer ser parceiro do SofáIPTV. Me conta como você trabalha hoje?`}
        aoCopiar={() => i.situacao === "novo" && aoMudar("em_conversa")}
      >
        WhatsApp
      </BotaoWhatsapp>
      <BotaoLink
        className="flex-1 px-2 tabela:flex-none tabela:px-3"
        href={`/painel/parceiros/novo?interessado=${i.id}`}
      >
        <Plus aria-hidden="true" className="size-4.5" />
        Cadastrar
      </BotaoLink>
      <Botao
        soIcone
        aria-label={`Descartar ${i.nome}`}
        disabled={ocupado}
        onClick={() => aoMudar("descartado")}
      >
        <X aria-hidden="true" className="size-4.5" />
      </Botao>
    </div>
  );
}
