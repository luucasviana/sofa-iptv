"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CircleDollarSign,
  Clock,
  type LucideIcon,
  ScanLine,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Carregado } from "@/components/demonstracao/carregado";
import { Cabecalho } from "@/components/painel/cabecalho";
import { EsperaDoPainel, usePainel } from "@/components/painel/moldura";
import { DatasDoPeriodo, type Escolha, usePeriodo } from "@/components/painel/periodo";
import { Alternador } from "@/components/ui/abas";
import { Avatar } from "@/components/ui/avatar";
import { Barra } from "@/components/ui/barra";
import { Botao } from "@/components/ui/botao";
import { Cartao } from "@/components/ui/cartao";
import { GraficoDias } from "@/components/ui/grafico-dias";
import { Indicador } from "@/components/ui/indicador";
import { LinkTexto } from "@/components/ui/link-texto";
import { Quadro } from "@/components/ui/quadro";
import { type Coluna, Tabela } from "@/components/ui/tabela";
import { classes } from "@/lib/classes";
import {
  type ParceiroDoPainel,
  painel_parceiros,
  painel_resumo,
  type Resumo,
  type Saque,
  saques,
} from "@/lib/dados";
import { useDados } from "@/lib/dados/use-dados";
import {
  contar,
  data,
  dataCurta,
  dataPorExtenso,
  diaIso,
  hora,
  numero,
  reais,
} from "@/lib/formatos";

const PERIODOS: { valor: Escolha; titulo: string }[] = [
  { valor: "1", titulo: "Hoje" },
  { valor: "7", titulo: "7 dias" },
  { valor: "30", titulo: "30 dias" },
  { valor: "90", titulo: "90 dias" },
  { valor: "datas", titulo: "Escolher datas" },
];

export function VisaoGeral() {
  const { hoje } = usePainel();
  const { escolha, setEscolha, periodo, setDatas, chave } = usePeriodo(hoje);
  const consulta = useDados(`visao:${chave}`, async () => {
    const [resumo, parceiros, pedidos] = await Promise.all([
      painel_resumo(periodo),
      painel_parceiros(periodo),
      saques(),
    ]);
    return { resumo, parceiros, abertos: pedidos.filter((s) => s.situacao === "aguardando") };
  });
  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Visão geral"
        texto={`${dataPorExtenso(hoje)}. Os números seguem o período escolhido.`}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Alternador
          rotulo="Período"
          opcoes={PERIODOS}
          valor={escolha}
          aoMudar={setEscolha}
          quebra
        />
        <p className="text-corpo text-discreto">
          {periodo.inicio === periodo.fim
            ? data(periodo.fim)
            : `${dataCurta(periodo.inicio)} a ${data(periodo.fim)}`}
        </p>
      </div>
      {escolha === "datas" && <DatasDoPeriodo periodo={periodo} hoje={hoje} aoAplicar={setDatas} />}
      <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
        {({ resumo, parceiros, abertos }) => (
          <>
            <Avisos resumo={resumo} abertos={abertos} parceiros={parceiros} hoje={hoje} />
            <Numeros resumo={resumo} emMeses={escolha === "30"} />
            <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
              <VendasPorDia resumo={resumo} />
              <VendasPorPlano resumo={resumo} />
            </div>
            <Parceiros parceiros={parceiros} />
          </>
        )}
      </Carregado>
    </div>
  );
}

const CORES = {
  principal: "bg-principal text-tinta",
  info: "bg-info-fundo text-info",
  atencao: "bg-atencao-fundo text-atencao",
};

function Atalho({
  href,
  icone: Icone,
  cor,
  titulo,
  children,
}: {
  href: string;
  icone: LucideIcon;
  cor: keyof typeof CORES;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={classes(
        "flex min-h-20 items-center gap-4 rounded-cartao border p-4 transition-colors",
        cor === "principal"
          ? "border-principal/60 bg-principal-fundo hover:border-principal"
          : "border-borda bg-superficie hover:border-discreto",
      )}
    >
      <span
        aria-hidden="true"
        className={classes(
          "flex size-11 shrink-0 items-center justify-center rounded-cartao",
          CORES[cor],
        )}
      >
        <Icone className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-forte">{titulo}</span>
        <span className="block text-mini text-texto">{children}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
    </Link>
  );
}

function Avisos({
  resumo,
  abertos,
  parceiros,
  hoje,
}: {
  resumo: Resumo;
  abertos: Saque[];
  parceiros: ParceiroDoPainel[];
  hoje: string;
}) {
  const { para_confirmar, aparelhos } = resumo;
  const [saque] = abertos;
  const total = abertos.reduce((soma, s) => soma + s.valor_centavos, 0);
  const quem = parceiros.find((p) => p.id === saque?.parceiro_id);
  const pediu = saque && diaIso(saque.pedido_em);
  return (
    <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr_1fr]">
      <Atalho
        href="/painel/pedidos"
        icone={ScanLine}
        cor={para_confirmar.pedidos ? "principal" : "info"}
        titulo={
          para_confirmar.pedidos
            ? `${contar(para_confirmar.pedidos, "pagamento", "pagamentos")} para confirmar`
            : "Nenhum pagamento para confirmar"
        }
      >
        {para_confirmar.pedidos
          ? `${reais(para_confirmar.total_centavos)} esperando você conferir no banco`
          : "Quando um cliente gerar um Pix, ele aparece aqui"}
      </Atalho>
      <Atalho
        href="/painel/parceiros"
        icone={CircleDollarSign}
        cor="info"
        titulo={
          abertos.length
            ? `${contar(abertos.length, "saque", "saques")} para pagar`
            : "Nenhum saque para pagar"
        }
      >
        {!saque || !pediu
          ? "Quando um parceiro pedir, ele aparece aqui"
          : abertos.length === 1
            ? `${quem?.nome} pediu ${reais(saque.valor_centavos)} ${pediu === hoje ? "hoje" : `em ${dataCurta(saque.pedido_em)}`} às ${hora(saque.pedido_em)}`
            : `${reais(total)} esperando o seu Pix`}
      </Atalho>
      <Atalho
        href="/painel/aparelhos?grupo=vence_em_7_dias"
        icone={Clock}
        cor="atencao"
        titulo="Vencem em até 7 dias"
      >
        {aparelhos.vencem_em_7_dias
          ? `${contar(aparelhos.vencem_em_7_dias, "assinatura", "assinaturas")}: lembre no WhatsApp`
          : "Nenhuma assinatura vence esta semana"}
      </Atalho>
    </div>
  );
}

function Numeros({ resumo, emMeses }: { resumo: Resumo; emMeses: boolean }) {
  const { vendas, variacao_pct: variacao, aparelhos, conversao_pct: conversao } = resumo;
  const Seta = (variacao ?? 0) < 0 ? ArrowDown : ArrowUp;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Indicador rotulo="Faturamento" valor={reais(vendas.faturamento_centavos)}>
        {variacao !== null && (
          <p>
            <Seta
              aria-hidden="true"
              className={classes("mr-1 inline size-3.5", variacao < 0 ? "text-erro" : "text-certo")}
            />
            <strong className="text-forte">{Math.abs(variacao)}%</strong>{" "}
            {variacao < 0 ? "abaixo" : "acima"} do {emMeses ? "mês" : "período"} anterior
          </p>
        )}
        <p>{contar(vendas.pagamentos, "pagamento confirmado", "pagamentos confirmados")}</p>
      </Indicador>
      <Indicador rotulo="Depois dos bônus" valor={reais(vendas.liquido_centavos)}>
        {reais(vendas.bonus_centavos)} de bônus para parceiros
      </Indicador>
      <Indicador rotulo="Assinantes ativos" valor={numero(aparelhos.ativos)}>
        {contar(vendas.novos, "novo", "novos")} · {contar(vendas.renovaram, "renovou", "renovaram")}
      </Indicador>
      <Indicador rotulo="Em teste grátis" valor={numero(aparelhos.em_teste)}>
        {conversao === null
          ? "Nenhum teste terminou no período"
          : `${conversao}% dos testes viram assinatura`}
      </Indicador>
    </div>
  );
}

function VendasPorDia({ resumo }: { resumo: Resumo }) {
  const [emTabela, setEmTabela] = useState(false);
  const { por_dia: dias, inicio, fim } = resumo;
  const melhor = dias.reduce((maior, dia) => (dia.vendas > maior.vendas ? dia : maior));
  return (
    <Cartao aria-labelledby="por-dia" className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <div className="min-w-0">
          <h2 id="por-dia" className="text-destaque font-semibold">
            Vendas por dia
          </h2>
          <p className="text-mini text-apoio">
            Pagamentos confirmados de {dataCurta(inicio)} a {dataCurta(fim)}.
            {melhor.vendas > 0 &&
              ` O melhor dia foi ${dataCurta(melhor.dia)}, com ${melhor.vendas}.`}
          </p>
        </div>
        <Botao
          variante="discreto"
          className="-mx-4.5 underline underline-offset-4 sm:mx-0 sm:-mr-4.5"
          onClick={() => setEmTabela((antes) => !antes)}
        >
          {emTabela ? "Ver como gráfico" : "Ver como tabela"}
        </Botao>
      </div>
      {emTabela ? (
        <div className="max-h-80 overflow-y-auto">
          <table className="w-full text-corpo">
            <caption className="sr-only">Vendas por dia</caption>
            <thead>
              <tr className="border-b border-borda text-mini text-apoio">
                <th scope="col" className="py-2 text-left">
                  Dia
                </th>
                <th scope="col" className="pr-3 text-right">
                  Vendas
                </th>
              </tr>
            </thead>
            <tbody>
              {dias.map(({ dia, vendas }) => (
                <tr key={dia} className="border-b border-borda-suave">
                  <td className="py-2">{data(dia)}</td>
                  <td className="pr-3 text-right font-semibold text-forte">{vendas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <GraficoDias dias={dias} />
      )}
    </Cartao>
  );
}

function VendasPorPlano({ resumo: { vendas, por_plano } }: { resumo: Resumo }) {
  const total = vendas.faturamento_centavos;
  return (
    <Cartao aria-labelledby="por-plano" className="flex flex-col gap-5">
      <div>
        <h2 id="por-plano" className="text-destaque font-semibold">
          Vendas por plano
        </h2>
        <p className="text-mini text-apoio">
          {reais(total)} em{" "}
          {contar(vendas.pagamentos, "pagamento confirmado", "pagamentos confirmados")}
        </p>
      </div>
      <ul className="flex flex-col gap-5">
        {por_plano.map(({ plano, nome, vendas: quantas, total_centavos }) => {
          const parte = total ? Math.round((total_centavos / total) * 100) : 0;
          return (
            <li key={plano} className="flex flex-col gap-2 text-corpo">
              <p className="flex justify-between gap-3">
                <span>
                  <strong className="font-semibold text-forte">{nome}</strong> ·{" "}
                  {contar(quantas, "venda", "vendas")}
                </span>
                <strong className="font-semibold text-forte">{reais(total_centavos)}</strong>
              </p>
              <Barra porcento={parte} />
              <p className="text-mini text-apoio">{parte}% do faturamento</p>
            </li>
          );
        })}
      </ul>
    </Cartao>
  );
}

function Parceiros({ parceiros }: { parceiros: ParceiroDoPainel[] }) {
  const somar = (campo: keyof ParceiroDoPainel["numeros"]) =>
    parceiros.reduce((soma, p) => soma + Number(p.numeros[campo]), 0);
  const aPagar = (centavos: number) =>
    centavos ? <strong className="text-forte">{reais(centavos)}</strong> : "Em dia";
  const colunas: Coluna<ParceiroDoPainel>[] = [
    {
      id: "parceiro",
      titulo: "Parceiro",
      total: "Total",
      celula: (p) => <NomeDoParceiro parceiro={p} />,
    },
    { id: "desconto", titulo: "Desconto", direita: true, celula: (p) => `${p.desconto_pct}%` },
    { id: "bonus", titulo: "Bônus", direita: true, celula: (p) => `${p.bonus_pct}%` },
    {
      id: "usaram",
      titulo: "Usaram o cupom",
      direita: true,
      total: somar("usaram"),
      celula: (p) => p.numeros.usaram,
    },
    {
      id: "pagaram",
      titulo: "Pagaram",
      direita: true,
      total: somar("pagaram"),
      celula: (p) => p.numeros.pagaram,
    },
    {
      id: "ativos",
      titulo: "Ativos",
      direita: true,
      total: somar("ativos"),
      celula: (p) => p.numeros.ativos,
    },
    {
      id: "vendas",
      titulo: "Vendas",
      direita: true,
      total: reais(somar("vendas_centavos")),
      celula: (p) => reais(p.numeros.vendas_centavos),
    },
    {
      id: "gerado",
      titulo: "Bônus gerado",
      direita: true,
      total: reais(somar("bonus_centavos")),
      celula: (p) => reais(p.numeros.bonus_centavos),
    },
    {
      id: "a-pagar",
      titulo: "A pagar",
      direita: true,
      total: reais(somar("a_receber_centavos")),
      celula: (p) => aPagar(p.numeros.a_receber_centavos),
    },
  ];
  return (
    <Quadro
      rotulo="Parceiros no período"
      alto={
        <>
          <div className="min-w-0 tabela:py-4">
            <h2 className="text-destaque font-semibold">Parceiros no período</h2>
            <p className="text-mini text-pretty text-apoio">
              Só conta quem usou o cupom, pagou, teve o Pix confirmado por você e está com a TV
              ativa.
            </p>
          </div>
          <LinkTexto href="/painel/parceiros">Ver parceiros</LinkTexto>
        </>
      }
    >
      <Tabela
        legenda="Parceiros no período"
        colunas={colunas}
        linhas={parceiros}
        chave={(p) => p.id}
        cartao={(p) => (
          <div className="flex flex-col gap-2 text-corpo">
            <NomeDoParceiro parceiro={p} />
            <p>
              {contar(p.numeros.usaram, "usou", "usaram")} ·{" "}
              {contar(p.numeros.pagaram, "pagou", "pagaram")} ·{" "}
              {contar(p.numeros.ativos, "ativo", "ativos")}
            </p>
            <p>
              Bônus {reais(p.numeros.bonus_centavos)} ·{" "}
              {p.numeros.a_receber_centavos
                ? `falta pagar ${reais(p.numeros.a_receber_centavos)}`
                : "tudo pago"}
            </p>
          </div>
        )}
      />
    </Quadro>
  );
}

const NomeDoParceiro = ({ parceiro }: { parceiro: ParceiroDoPainel }) => (
  <Link
    href={`/painel/parceiros?parceiro=${parceiro.cupom}`}
    className="flex min-h-11 items-center gap-3 rounded-botao hover:underline"
  >
    <Avatar nome={parceiro.nome} />
    <span className="leading-tight">
      <span className="block font-semibold text-forte">{parceiro.nome}</span>
      <span className="font-mono text-mini text-apoio">{parceiro.cupom}</span>
    </span>
  </Link>
);
