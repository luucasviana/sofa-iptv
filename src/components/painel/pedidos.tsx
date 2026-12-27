"use client";

import { Check, CircleCheck, Download, Inbox, SearchX } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useDeferredValue, useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Cabecalho } from "@/components/painel/cabecalho";
import { FiltrosDeVenda } from "@/components/painel/filtros";
import { EsperaDoPainel, usePainel } from "@/components/painel/moldura";
import { DatasDoPeriodo, type Escolha, usePeriodo } from "@/components/painel/periodo";
import { Aviso } from "@/components/ui/aviso";
import { Botao } from "@/components/ui/botao";
import { CampoBusca, Selecao } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Contador } from "@/components/ui/contador";
import { Dialogo } from "@/components/ui/dialogo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Filtro } from "@/components/ui/filtro";
import { Paginacao } from "@/components/ui/paginacao";
import { Quadro } from "@/components/ui/quadro";
import { Selo } from "@/components/ui/selo";
import { type Coluna, Tabela } from "@/components/ui/tabela";
import {
  cancelar_pedido,
  confirmar_pedido,
  contar_pedidos,
  type FiltroDePedidos,
  type PedidoDoPainel,
  painel_pedidos,
  type SituacaoDoPedido,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import {
  celularEscondido,
  data,
  dataHora,
  diaIso,
  hora,
  maiuscula,
  paraDigitar,
  quando,
  reais,
} from "@/lib/formatos";
import { baixarPlanilha } from "@/lib/planilha";

const POR_PAGINA = 8;

const PERIODOS: { valor: Escolha; titulo: string }[] = [
  { valor: "1", titulo: "Hoje" },
  { valor: "7", titulo: "Últimos 7 dias" },
  { valor: "30", titulo: "Últimos 30 dias" },
  { valor: "90", titulo: "Últimos 90 dias" },
  { valor: "datas", titulo: "Escolher datas" },
];

const SITUACOES = {
  aguardando: { tom: "atencao", titulo: "Para confirmar" },
  confirmado: { tom: "certo", titulo: "Confirmado" },
  cancelado: { tom: "neutro", titulo: "Cancelado" },
} as const;

export function Pedidos() {
  const { hoje } = usePainel();
  const router = useRouter();
  const pedidoDoLink = Number(useSearchParams().get("pedido")) || null;
  const [aberto, setAberto] = useState(pedidoDoLink);
  const [cancelando, setCancelando] = useState<PedidoDoPainel | null>(null);
  const [feito, setFeito] = useState<{ titulo: string; texto: string } | null>(null);

  const espera = useDados("para-confirmar", () =>
    painel_pedidos({ situacao: "aguardando", antigosPrimeiro: true }),
  );
  const pedidoAberto = espera.dados?.find((p) => p.numero === aberto) ?? null;

  function fechar() {
    setAberto(null);
    // Quem chegou por um link de pedido não abre a mesma janela de novo ao recarregar.
    if (pedidoDoLink) router.replace("/painel/pedidos", { scroll: false });
  }

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Pedidos"
        texto="Cada pedido vira venda quando você confirma que o Pix caiu na sua conta."
      />
      {feito && (
        <Aviso tom="certo" titulo={feito.titulo}>
          {feito.texto}
        </Aviso>
      )}
      <Carregado consulta={espera} espera={<Esqueleto className="h-80" />}>
        {(pedidos) => (
          <ParaConfirmar
            pedidos={pedidos}
            hoje={hoje}
            aoConfirmar={(p) => setAberto(p.numero)}
            aoCancelar={setCancelando}
          />
        )}
      </Carregado>
      <Lista hoje={hoje} />
      <Confirmar
        pedido={pedidoAberto}
        hoje={hoje}
        aoFechar={fechar}
        aoConfirmar={(p) => {
          setFeito({
            titulo: `Pagamento do pedido nº ${p.numero} confirmado`,
            texto: `A TV ${p.codigo} foi liberada.${p.parceiro ? ` ${p.parceiro} ganhou ${reais(p.bonus_centavos ?? 0)} de bônus.` : ""}`,
          });
          fechar();
        }}
      />
      <Cancelar
        pedido={cancelando}
        aoFechar={() => setCancelando(null)}
        aoCancelar={(p) => {
          setFeito({
            titulo: `Pedido nº ${p.numero} cancelado`,
            texto: "Para assinar, o cliente precisa gerar um Pix novo.",
          });
          setCancelando(null);
        }}
      />
    </div>
  );
}

const nomeDoPlano = (p: PedidoDoPainel) => `${p.plano_nome}${p.renovacao ? " (renovação)" : ""}`;

/** Hoje só a hora; em outro dia, a data junto. */
const avisou = (texto: string, hoje: string) =>
  diaIso(texto) === hoje ? `às ${hora(texto)}` : `em ${dataHora(texto)}`;

function ParaConfirmar({
  pedidos,
  hoje,
  aoConfirmar,
  aoCancelar,
}: {
  pedidos: PedidoDoPainel[];
  hoje: string;
  aoConfirmar: (pedido: PedidoDoPainel) => void;
  aoCancelar: (pedido: PedidoDoPainel) => void;
}) {
  const total = pedidos.reduce((soma, p) => soma + p.total_centavos, 0);
  if (pedidos.length === 0) {
    return (
      <EstadoVazio icone={CircleCheck} titulo="Nenhum pagamento para confirmar">
        Quando um cliente gerar um Pix, o pedido aparece aqui.
      </EstadoVazio>
    );
  }
  return (
    <Cartao destaque aria-labelledby="para-confirmar" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="para-confirmar" className="flex items-center gap-2.5 text-destaque font-semibold">
            Para confirmar <Contador valor={pedidos.length} texto="pedidos" />
          </h2>
          <p className="text-mini text-apoio">
            Abra o app do seu banco, ache o Pix com o valor exato e confirme. Os pedidos mais
            antigos aparecem primeiro.
          </p>
        </div>
        <p className="text-corpo">
          Total esperando: <strong className="text-forte">{reais(total)}</strong>
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {pedidos.map((p) => (
          <li
            key={p.numero}
            className="grid items-center gap-x-5 gap-y-3 rounded-cartao border border-borda-suave bg-rebaixado p-4 md:grid-cols-[1fr_auto] xl:grid-cols-[1fr_auto_6rem_auto]"
          >
            <div className="min-w-0 text-mini text-apoio">
              <p>
                Pedido nº {p.numero} · {quando(p.criado_em, hoje)}
              </p>
              <p className="py-0.5 text-base font-semibold text-forte">
                {nomeDoPlano(p)} · <span className="whitespace-nowrap">{p.codigo}</span>
              </p>
              <p>
                {p.cupom ? `Cupom ${p.cupom} (${p.desconto_pct}% de desconto)` : "Sem cupom"} ·{" "}
                {p.cliente_nome} ·{" "}
                <span className="whitespace-nowrap">{celularEscondido(p.cliente_whatsapp)}</span>
              </p>
            </div>
            <div className="md:justify-self-end">
              {p.avisou_em ? (
                <Selo tom="certo">Avisou que pagou {avisou(p.avisou_em, hoje)}</Selo>
              ) : (
                <Selo>Ainda não avisou</Selo>
              )}
            </div>
            <p className="text-secao font-bold text-forte xl:text-right">
              {reais(p.total_centavos)}
            </p>
            <div className="flex gap-3 max-sm:flex-col-reverse">
              <Botao aria-label={`Cancelar pedido nº ${p.numero}`} onClick={() => aoCancelar(p)}>
                Cancelar
              </Botao>
              <Botao
                variante="principal"
                aria-label={`Confirmar pagamento do pedido nº ${p.numero}`}
                onClick={() => aoConfirmar(p)}
              >
                <Check aria-hidden="true" className="size-4.5" />
                Confirmar pagamento
              </Botao>
            </div>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

const Item = ({ children }: { children: ReactNode }) => (
  <li className="flex gap-2.5">
    <Check aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-certo" />
    <span className="min-w-0">{children}</span>
  </li>
);

function Confirmar({
  pedido,
  hoje,
  aoFechar,
  aoConfirmar,
}: {
  pedido: PedidoDoPainel | null;
  hoje: string;
  aoFechar: () => void;
  aoConfirmar: (pedido: PedidoDoPainel) => void;
}) {
  const [{ fazendo, erro, limpar }, confirmar] = useAcao(async (p: PedidoDoPainel) => {
    await confirmar_pedido(p.numero);
    aoConfirmar(p);
  });
  return (
    <Dialogo
      aberto={pedido !== null}
      titulo="Confirmar este pagamento?"
      aoFechar={() => {
        limpar();
        aoFechar();
      }}
      acoes={
        pedido && (
          <>
            <Botao onClick={aoFechar}>Voltar</Botao>
            <Botao variante="principal" disabled={fazendo} onClick={() => confirmar(pedido)}>
              <Check aria-hidden="true" className="size-4.5" />
              {fazendo ? "Confirmando" : "Sim, o Pix caiu. Confirmar"}
            </Botao>
          </>
        )
      }
    >
      {pedido && (
        <div className="flex flex-col gap-4 text-corpo">
          <p className="text-apoio">
            Pedido nº {pedido.numero} · {quando(pedido.criado_em, hoje)} · {nomeDoPlano(pedido)}
            {pedido.cupom && ` com cupom ${pedido.cupom}`}
          </p>
          <div className="flex flex-col gap-2 rounded-cartao border border-borda-suave bg-rebaixado p-4">
            <p>Confira no app do seu banco se caiu um Pix assim:</p>
            <p className="text-titulo font-bold text-forte">{reais(pedido.total_centavos)}</p>
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                { nome: "Nome informado", valor: pedido.cliente_nome },
                {
                  nome: "Avisou que pagou",
                  valor: pedido.avisou_em
                    ? maiuscula(quando(pedido.avisou_em, hoje))
                    : "Ainda não avisou",
                },
                { nome: "Identificador do Pix", valor: pedido.identificador_pix },
              ].map(({ nome, valor }) => (
                <div key={nome}>
                  <dt className="text-mini text-apoio">{nome}</dt>
                  <dd className="font-semibold break-words text-forte">{valor}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-semibold">Ao confirmar:</h3>
            <ul className="flex flex-col gap-2">
              <Item>
                A TV <strong className="text-forte">{pedido.codigo}</strong> é liberada no plano{" "}
                {pedido.plano_nome},{" "}
                {pedido.valido_ate ? `até ${data(pedido.valido_ate)}` : "sem data de fim"}.
              </Item>
              {pedido.parceiro && (
                <Item>
                  {pedido.parceiro} ganha{" "}
                  <strong className="text-forte">{reais(pedido.bonus_centavos ?? 0)}</strong> de
                  bônus: {pedido.bonus_pct}% do valor pago com o cupom {pedido.cupom}.
                </Item>
              )}
              <Item>O cliente vê na hora que o plano está ativo.</Item>
            </ul>
          </div>
          <Recusado erro={erro} />
          <p className="text-mini text-apoio">
            Se o Pix ainda não caiu, não confirme. O pedido continua esperando.
          </p>
        </div>
      )}
    </Dialogo>
  );
}

function Cancelar({
  pedido,
  aoFechar,
  aoCancelar,
}: {
  pedido: PedidoDoPainel | null;
  aoFechar: () => void;
  aoCancelar: (pedido: PedidoDoPainel) => void;
}) {
  const [{ fazendo, erro, limpar }, cancelar] = useAcao(async (p: PedidoDoPainel) => {
    await cancelar_pedido(p.numero);
    aoCancelar(p);
  });
  return (
    <Dialogo
      aberto={pedido !== null}
      titulo="Cancelar este pedido?"
      aoFechar={() => {
        limpar();
        aoFechar();
      }}
      acoes={
        pedido && (
          <>
            <Botao onClick={aoFechar}>Voltar</Botao>
            <Botao variante="principal" disabled={fazendo} onClick={() => cancelar(pedido)}>
              {fazendo ? "Cancelando" : "Sim, cancelar o pedido"}
            </Botao>
          </>
        )
      }
    >
      {pedido && (
        <div className="flex flex-col gap-4 text-corpo">
          <p>
            Pedido nº {pedido.numero}, de {pedido.cliente_nome}, no valor de{" "}
            {reais(pedido.total_centavos)}. Depois de cancelado, ele não volta: o cliente precisa
            gerar um Pix novo.
          </p>
          {pedido.avisou_em && (
            <Aviso tom="atencao" titulo="Este cliente avisou que pagou">
              Confira no app do seu banco antes de cancelar.
            </Aviso>
          )}
          <Recusado erro={erro} />
        </div>
      )}
    </Dialogo>
  );
}

type Aba = Exclude<SituacaoDoPedido, "aguardando"> | "todos";

function Lista({ hoje }: { hoje: string }) {
  const { escolha, setEscolha, periodo, setDatas, chave } = usePeriodo(hoje);
  const [aba, setAba] = useState<Aba>("confirmado");
  const [plano, setPlano] = useState("");
  const [cupom, setCupom] = useState("");
  const [busca, setBusca] = useState("");
  const buscaCalma = useDeferredValue(busca);
  const [pagina, setPagina] = useState(0);

  const filtro: FiltroDePedidos = { ...periodo, plano, cupom, busca: buscaCalma };
  const situacao = aba === "todos" ? undefined : aba;
  const chaveDoFiltro = [chave, plano, cupom, buscaCalma].join("|");
  const consulta = useDados(`pedidos:${aba}:${pagina}:${chaveDoFiltro}`, async () => {
    const [linhas, contagem] = await Promise.all([
      painel_pedidos({ ...filtro, situacao, limite: POR_PAGINA, pular: pagina * POR_PAGINA }),
      contar_pedidos(filtro),
    ]);
    return { linhas, contagem };
  });

  const [exportacao, exportar] = useAcao(async () => {
    const linhas = await painel_pedidos({ ...filtro, situacao });
    baixarPlanilha(`pedidos-${periodo.inicio}-a-${periodo.fim}.csv`, [
      [
        "Pedido",
        "Data",
        "Situação",
        "Aparelho",
        "Cliente",
        "WhatsApp",
        "Plano",
        "Renovação",
        "Cupom",
        "Valor (R$)",
        "Bônus (R$)",
        "Confirmado em",
      ],
      ...linhas.map((p) => [
        p.numero,
        `${data(p.criado_em)} ${hora(p.criado_em)}`,
        SITUACOES[p.situacao].titulo,
        p.codigo,
        p.cliente_nome,
        p.cliente_whatsapp,
        p.plano_nome,
        p.renovacao ? "Sim" : "Não",
        p.cupom,
        paraDigitar(p.total_centavos),
        p.bonus_centavos === null ? null : paraDigitar(p.bonus_centavos),
        p.confirmado_em && `${data(p.confirmado_em)} ${hora(p.confirmado_em)}`,
      ]),
    ]);
  });

  /** Mudou o filtro: volta para a primeira página. */
  const filtrar =
    <V,>(mudar: (valor: V) => void) =>
    (valor: V) => {
      mudar(valor);
      setPagina(0);
    };

  return (
    <section aria-labelledby="historico" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="historico" className="text-secao font-semibold">
          Histórico
        </h2>
        <Botao disabled={exportacao.fazendo} onClick={() => exportar()}>
          <Download aria-hidden="true" className="size-4.5" />
          Exportar planilha
        </Botao>
      </div>
      <Recusado erro={exportacao.erro} />
      <div className="grid grid-cols-2 gap-3 xl:flex">
        <Selecao
          compacta
          rotulo="Período"
          className="max-xl:col-span-2"
          opcoes={PERIODOS}
          value={escolha}
          onChange={(e) => filtrar(setEscolha)(e.target.value as Escolha)}
        />
        <FiltrosDeVenda
          plano={plano}
          cupom={cupom}
          aoMudarPlano={filtrar(setPlano)}
          aoMudarCupom={filtrar(setCupom)}
        />
        <CampoBusca
          rotulo="Buscar por pedido, aparelho, WhatsApp ou cupom"
          placeholder="Buscar por pedido, aparelho, WhatsApp ou cupom"
          className="max-xl:col-span-2 xl:flex-1"
          value={busca}
          onChange={(e) => filtrar(setBusca)(e.target.value)}
        />
      </div>
      {escolha === "datas" && (
        <DatasDoPeriodo periodo={periodo} hoje={hoje} aoAplicar={filtrar(setDatas)} />
      )}
      <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
        {({ linhas, contagem }) => (
          <Quadro
            rotulo="Histórico de pedidos"
            alto={
              <>
                <Filtro
                  rotulo="Situação"
                  valor={aba}
                  aoMudar={filtrar(setAba)}
                  opcoes={[
                    { valor: "confirmado", titulo: "Confirmados", contagem: contagem.confirmado },
                    { valor: "cancelado", titulo: "Cancelados", contagem: contagem.cancelado },
                    { valor: "todos", titulo: "Todos", contagem: contagem.todos },
                  ]}
                />
                <p className="text-corpo">
                  Confirmado no período:{" "}
                  <strong className="text-forte">{reais(contagem.confirmado_centavos)}</strong>
                </p>
              </>
            }
            rodape={
              <Paginacao
                pagina={pagina}
                porPagina={POR_PAGINA}
                total={contagem[aba]}
                texto={
                  {
                    confirmado: "pedidos confirmados",
                    cancelado: "pedidos cancelados",
                    todos: "pedidos",
                  }[aba]
                }
                aoMudar={setPagina}
              />
            }
          >
            {linhas.length ? (
              <Tabela
                legenda="Histórico de pedidos"
                colunas={colunas(aba)}
                linhas={linhas}
                chave={(p) => String(p.numero)}
                cartao={(p) => <CartaoDoPedido pedido={p} comSituacao={aba === "todos"} />}
              />
            ) : (
              <SemPedidos filtrado={Boolean(plano || cupom || busca)} />
            )}
          </Quadro>
        )}
      </Carregado>
    </section>
  );
}

const SemPedidos = ({ filtrado }: { filtrado: boolean }) => (
  <div className="tabela:p-5">
    <EstadoVazio
      icone={filtrado ? SearchX : Inbox}
      titulo={filtrado ? "Nenhum pedido com este filtro" : "Nenhum pedido neste período"}
    >
      {filtrado ? "Tire o filtro ou mude a busca." : "Escolha um período maior."}
    </EstadoVazio>
  </div>
);

const Situacao = ({ pedido }: { pedido: PedidoDoPainel }) => (
  <Selo tom={SITUACOES[pedido.situacao].tom}>{SITUACOES[pedido.situacao].titulo}</Selo>
);

function colunas(aba: Aba): Coluna<PedidoDoPainel>[] {
  return [
    { id: "pedido", titulo: "Pedido", celula: (p) => p.numero },
    { id: "data", titulo: "Data", celula: (p) => dataHora(p.criado_em) },
    {
      id: "aparelho",
      titulo: "Aparelho",
      celula: (p) => <span className="whitespace-nowrap text-forte">{p.codigo}</span>,
    },
    {
      id: "cliente",
      titulo: "Cliente",
      celula: (p) => (
        <span className="whitespace-nowrap">{celularEscondido(p.cliente_whatsapp)}</span>
      ),
    },
    {
      id: "plano",
      titulo: "Plano",
      celula: (p) => (
        <span className="leading-tight text-forte">
          {p.plano_nome}
          {p.renovacao && <span className="block text-mini text-apoio">renovação</span>}
        </span>
      ),
    },
    { id: "cupom", titulo: "Cupom", celula: (p) => p.cupom ?? "—" },
    {
      id: "valor",
      titulo: aba === "confirmado" ? "Valor pago" : "Valor",
      direita: true,
      celula: (p) => (
        <strong className="whitespace-nowrap text-forte">{reais(p.total_centavos)}</strong>
      ),
    },
    {
      id: "bonus",
      titulo: "Bônus",
      direita: true,
      celula: (p) => (
        <span className="whitespace-nowrap">
          {p.bonus_centavos === null || p.situacao === "cancelado" ? "—" : reais(p.bonus_centavos)}
        </span>
      ),
    },
    aba === "todos"
      ? { id: "situacao", titulo: "Situação", celula: (p) => <Situacao pedido={p} /> }
      : {
          id: "quando",
          titulo: aba === "confirmado" ? "Confirmado em" : "Cancelado em",
          celula: (p) => {
            const dia = aba === "confirmado" ? p.confirmado_em : p.cancelado_em;
            // Sem data: ninguém cancelou, o pedido venceu sem pagamento.
            return dia ? dataHora(dia) : "Venceu sozinho";
          },
        },
  ];
}

const CartaoDoPedido = ({
  pedido: p,
  comSituacao,
}: {
  pedido: PedidoDoPainel;
  comSituacao: boolean;
}) => (
  <div className="flex flex-col gap-1 text-mini text-apoio">
    <div className="flex items-start justify-between gap-3">
      <p>
        Pedido nº {p.numero} · {dataHora(p.criado_em)}
      </p>
      <strong className="text-destaque leading-none text-forte">{reais(p.total_centavos)}</strong>
    </div>
    <p className="text-corpo font-semibold text-forte">{nomeDoPlano(p)}</p>
    <p className="text-texto">{p.codigo}</p>
    <p>
      {celularEscondido(p.cliente_whatsapp)} · {p.cupom ? `cupom ${p.cupom}` : "sem cupom"}
      {p.bonus_centavos !== null &&
        p.situacao !== "cancelado" &&
        ` · bônus ${reais(p.bonus_centavos)}`}
    </p>
    {comSituacao ? (
      <div className="mt-1.5">
        <Situacao pedido={p} />
      </div>
    ) : (
      p.confirmado_em && <p>Confirmado em {dataHora(p.confirmado_em)}</p>
    )}
  </div>
);
