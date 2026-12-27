"use client";

import {
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock,
  KeyRound,
  Plus,
  ScanLine,
  Users,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type FormEvent, Fragment, useRef, useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Cabecalho } from "@/components/painel/cabecalho";
import { CamposDoCupom, type Condicoes, lerCondicoes } from "@/components/painel/campos-do-cupom";
import { ConvitePronto } from "@/components/painel/convite-pronto";
import { EsperaDoPainel, usePainel } from "@/components/painel/moldura";
import { Pessoa } from "@/components/painel/pessoa";
import { Avatar } from "@/components/ui/avatar";
import { Aviso } from "@/components/ui/aviso";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { BotaoCopiar } from "@/components/ui/botao-copiar";
import { Cartao } from "@/components/ui/cartao";
import { Contador } from "@/components/ui/contador";
import { Dialogo } from "@/components/ui/dialogo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Indicador } from "@/components/ui/indicador";
import { Nota } from "@/components/ui/nota";
import { Quadro } from "@/components/ui/quadro";
import { Selo } from "@/components/ui/selo";
import { Tabela } from "@/components/ui/tabela";
import {
  type ConviteCriado,
  criar_convite,
  interessados,
  marcar_saque_pago,
  mudar_parceiro,
  type ParceiroDoPainel,
  type PlanoDoPainel,
  painel_parceiros,
  planos,
  type Saque,
  saques,
  vendas_do_saque,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { contar, dataCurta, diaIso, hora, reais, somarDias } from "@/lib/formatos";

export function Parceiros() {
  const doLink = useSearchParams().get("parceiro");
  const { hoje, resumo } = usePainel();
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const revisao = useRef<HTMLDivElement>(null);
  const consulta = useDados("parceiros", async () => {
    const [lista, pedidos, dosPlanos, candidatos] = await Promise.all([
      painel_parceiros(),
      saques(),
      planos(),
      interessados(),
    ]);
    return {
      lista,
      pedidos,
      dosPlanos,
      novos: candidatos.filter((i) => i.situacao === "novo").length,
    };
  });
  const novos = consulta.dados?.novos ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Parceiros"
        texto="O parceiro pede o saque do bônus no painel dele. Você confere as vendas, faz o Pix e marca como pago."
      >
        <BotaoLink href="/painel/interessados">
          Interessados <Contador valor={novos} texto="novos" />
        </BotaoLink>
        <BotaoLink variante="principal" href="/painel/parceiros/novo">
          <Plus aria-hidden="true" className="size-4.5" />
          Novo parceiro
        </BotaoLink>
      </Cabecalho>
      <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
        {({ lista, pedidos, dosPlanos }) => {
          const pagos = pedidos.filter((s) => s.pago_em);
          const recentes = pagos.filter(
            (s) => s.pago_em && diaIso(s.pago_em) >= somarDias(hoje, -29),
          );
          const somar = (quais: Saque[]) => quais.reduce((soma, s) => soma + s.valor_centavos, 0);
          const { vendas, saques_para_pagar: aPagar } = resumo;
          const atual =
            lista.find((p) => p.id === escolhido) ??
            lista.find((p) => p.cupom === doLink) ??
            lista.find((p) => p.saque_aberto) ??
            lista[0];
          return (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <Indicador rotulo="Saques para pagar" valor={reais(aPagar.total_centavos)}>
                  {contar(aPagar.pedidos, "pedido", "pedidos")} esperando o seu Pix
                </Indicador>
                <Indicador
                  rotulo="Bônus ainda não pago"
                  valor={reais(lista.reduce((s, p) => s + p.numeros.a_receber_centavos, 0))}
                >
                  Só vira saque 10 dias depois da venda
                </Indicador>
                <Indicador rotulo="Pago nos últimos 30 dias" valor={reais(somar(recentes))}>
                  {contar(recentes.length, "repasse", "repasses")} por Pix
                </Indicador>
                <Indicador
                  rotulo="Vendas com cupom"
                  valor={`${vendas.com_cupom} de ${vendas.pagamentos}`}
                >
                  {vendas.pagamentos ? Math.round((vendas.com_cupom / vendas.pagamentos) * 100) : 0}
                  % dos pagamentos confirmados
                </Indicador>
              </div>
              {atual ? (
                <div className="grid items-start gap-5 xl:grid-cols-[1.2fr_1fr]">
                  <div className="flex min-w-0 flex-col gap-5 max-xl:order-last">
                    <Lista
                      lista={lista}
                      atual={atual.id}
                      aoEscolher={(id) => {
                        setEscolhido(id);
                        // No celular a revisão fica no alto: leva a pessoa até lá.
                        revisao.current?.scrollIntoView({ block: "nearest" });
                      }}
                    />
                    <Repasses lista={lista} pagos={pagos.slice(0, 6)} />
                  </div>
                  <div ref={revisao} className="min-w-0 scroll-mt-4">
                    <Revisao
                      key={atual.id}
                      parceiro={atual}
                      hoje={hoje}
                      planos={dosPlanos}
                      saque={pedidos.find((s) => s.id === atual.saque_aberto)}
                    />
                  </div>
                </div>
              ) : (
                <EstadoVazio icone={Users} titulo="Nenhum parceiro ainda">
                  Cadastre o primeiro em Novo parceiro.
                </EstadoVazio>
              )}
            </>
          );
        }}
      </Carregado>
    </div>
  );
}

function Lista({
  lista,
  atual,
  aoEscolher,
}: {
  lista: ParceiroDoPainel[];
  atual: string;
  aoEscolher: (id: string) => void;
}) {
  return (
    <Quadro
      estreita
      rotulo="Seus parceiros"
      alto={
        <>
          <h2 className="text-destaque font-semibold">Seus parceiros</h2>
          <p className="text-mini text-apoio">Últimos 30 dias</p>
        </>
      }
    >
      <Tabela
        estreita
        legenda="Seus parceiros"
        linhas={lista}
        chave={(p) => p.id}
        destacada={(p) => p.id === atual}
        cartao={(p) => (
          <div className="flex items-center justify-between gap-3 text-corpo">
            <Escolher parceiro={p} atual={p.id === atual} aoEscolher={aoEscolher} />
            <APagar parceiro={p} />
          </div>
        )}
        colunas={[
          {
            id: "parceiro",
            titulo: "Parceiro",
            celula: (p) => <Escolher parceiro={p} atual={p.id === atual} aoEscolher={aoEscolher} />,
          },
          {
            id: "desconto",
            titulo: "Desconto",
            direita: true,
            celula: (p) => `${p.desconto_pct}%`,
          },
          { id: "bonus", titulo: "Bônus", direita: true, celula: (p) => `${p.bonus_pct}%` },
          { id: "pagaram", titulo: "Pagaram", direita: true, celula: (p) => p.numeros.pagaram },
          {
            id: "a-pagar",
            titulo: "A pagar",
            direita: true,
            celula: (p) => <APagar parceiro={p} />,
          },
        ]}
      />
    </Quadro>
  );
}

const Escolher = ({
  parceiro: p,
  atual,
  aoEscolher,
}: {
  parceiro: ParceiroDoPainel;
  atual: boolean;
  aoEscolher: (id: string) => void;
}) => (
  <Botao
    variante="discreto"
    aria-pressed={atual}
    className="-ml-2 justify-start px-2 text-left"
    onClick={() => aoEscolher(p.id)}
  >
    <Avatar nome={p.nome} />
    <span className="leading-tight">
      <span className="block text-forte">{p.nome}</span>
      <span className="font-mono text-mini font-normal text-apoio">
        {p.cupom}
        {!p.cupom_ativo && " · pausado"}
      </span>
    </span>
  </Botao>
);

const APagar = ({ parceiro: { numeros, saque_aberto } }: { parceiro: ParceiroDoPainel }) => (
  <span className="text-right leading-tight whitespace-nowrap">
    {numeros.a_receber_centavos ? (
      <strong className="text-forte">{reais(numeros.a_receber_centavos)}</strong>
    ) : (
      "Em dia"
    )}
    {saque_aberto && <span className="block text-mini text-info">pediu saque</span>}
  </span>
);

function Repasses({ lista, pagos }: { lista: ParceiroDoPainel[]; pagos: Saque[] }) {
  return (
    <Cartao aria-labelledby="repasses" className="flex flex-col gap-2">
      <h2 id="repasses" className="text-destaque font-semibold">
        Últimos repasses
      </h2>
      {pagos.length === 0 && <p className="text-corpo text-apoio">Nenhum repasse feito ainda.</p>}
      <ul className="text-corpo">
        {pagos.map((s) => (
          <li
            key={s.id}
            className="flex items-center gap-4 border-t border-borda-suave py-3 last:pb-0"
          >
            <span className="w-12 shrink-0 text-discreto">{s.pago_em && dataCurta(s.pago_em)}</span>
            <span className="min-w-0 flex-1">
              <span className="text-forte">{lista.find((p) => p.id === s.parceiro_id)?.nome}</span>{" "}
              · {contar(s.vendas, "venda", "vendas")}
            </span>
            <strong className="text-forte">{reais(s.valor_centavos)}</strong>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

function Revisao({
  parceiro,
  saque,
  hoje,
  planos: dosPlanos,
}: {
  parceiro: ParceiroDoPainel;
  saque?: Saque;
  hoje: string;
  planos: PlanoDoPainel[];
}) {
  const [editando, setEditando] = useState(false);
  const [convite, setConvite] = useState<ConviteCriado | null>(null);
  const [pago, setPago] = useState<Saque | null>(null);
  const [{ fazendo, erro }, convidar] = useAcao(async () =>
    setConvite(await criar_convite(parceiro.id)),
  );
  const { numeros: n } = parceiro;
  const funil = [
    { valor: n.usaram, texto: "usaram o cupom" },
    { valor: n.pagaram, texto: "pagaram" },
    { valor: n.ativos, texto: "TVs ativas" },
  ];
  return (
    <Cartao aria-label={`Parceiro ${parceiro.nome}`} className="flex flex-col gap-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <Pessoa {...parceiro} />
        <Botao onClick={() => setEditando(true)}>Editar</Botao>
      </div>
      <ul className="flex items-stretch gap-1.5">
        {funil.map(({ valor, texto }, i) => (
          <Fragment key={texto}>
            {i > 0 && (
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="size-4 text-discreto" />
              </li>
            )}
            <li className="min-w-0 flex-1 rounded-cartao border border-borda-suave bg-rebaixado p-3">
              <strong className="block text-secao text-forte">{valor}</strong>
              <span className="text-mini text-apoio">{texto}</span>
            </li>
          </Fragment>
        ))}
      </ul>
      {pago && (
        <Aviso tom="certo" titulo={`Saque de ${reais(pago.valor_centavos)} marcado como pago`}>
          {contar(pago.vendas, "venda passou", "vendas passaram")} para Recebido no painel de{" "}
          {parceiro.nome}.
        </Aviso>
      )}
      {saque ? (
        <PagarSaque saque={saque} parceiro={parceiro} hoje={hoje} aoPagar={() => setPago(saque)} />
      ) : (
        <SemSaque parceiro={parceiro} />
      )}
      {!parceiro.tem_acesso && (
        <Nota icone={KeyRound}>
          <p>{parceiro.nome} ainda não criou a senha do painel.</p>
          <Botao className="mt-3 mb-1" disabled={fazendo} onClick={() => convidar()}>
            Gerar outro link de acesso
          </Botao>
        </Nota>
      )}
      <Recusado erro={erro} />
      <Editar
        aberto={editando}
        parceiro={parceiro}
        planos={dosPlanos}
        aoFechar={() => setEditando(false)}
        aoConvidar={
          parceiro.tem_acesso
            ? () => {
                setEditando(false);
                convidar();
              }
            : undefined
        }
      />
      <Dialogo
        aberto={convite !== null}
        titulo="Link de acesso novo"
        aoFechar={() => setConvite(null)}
      >
        {convite && <ConvitePronto convite={convite} parceiro={parceiro} />}
      </Dialogo>
    </Cartao>
  );
}

const noPrazo = ({ numeros: n }: ParceiroDoPainel) =>
  n.no_prazo_vendas > 0 && (
    <Nota icone={Clock}>
      <strong className="text-forte">{reais(n.no_prazo_centavos)}</strong> de{" "}
      {contar(n.no_prazo_vendas, "venda", "vendas")} ainda no prazo de 10 dias.{" "}
      {n.libera_primeiro &&
        n.libera_ultimo &&
        (n.libera_primeiro === n.libera_ultimo
          ? `Libera em ${dataCurta(n.libera_primeiro)}.`
          : `Liberam entre ${dataCurta(n.libera_primeiro)} e ${dataCurta(n.libera_ultimo)}.`)}
    </Nota>
  );

function SemSaque({ parceiro }: { parceiro: ParceiroDoPainel }) {
  const { disponivel_centavos: disponivel, disponivel_vendas } = parceiro.numeros;
  return (
    <>
      <Nota icone={CircleDollarSign}>
        <p className="font-semibold text-forte">Nenhum saque pedido</p>
        {disponivel > 0
          ? `${reais(disponivel)} de ${contar(disponivel_vendas, "venda", "vendas")} já pode ser sacado. Quando ${parceiro.nome} pedir, o pagamento aparece aqui.`
          : "Quando houver bônus liberado e o parceiro pedir, o pagamento aparece aqui."}
      </Nota>
      {noPrazo(parceiro)}
    </>
  );
}

function PagarSaque({
  saque,
  parceiro,
  hoje,
  aoPagar,
}: {
  saque: Saque;
  parceiro: ParceiroDoPainel;
  hoje: string;
  aoPagar: () => void;
}) {
  const consulta = useDados(`vendas:${saque.id}`, () => vendas_do_saque(saque.id));
  const [{ fazendo, erro }, pagar] = useAcao(async () => {
    // A chave da tela vai junto: se o parceiro trocou depois, o banco recusa.
    await marcar_saque_pago(saque.id, saque.pix_chave);
    aoPagar();
  });
  const dia = diaIso(saque.pedido_em);
  const vendas = contar(saque.vendas, "venda", "vendas");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-cartao border border-info/45 bg-info-fundo p-4">
        <div className="flex items-center gap-3">
          <CircleDollarSign aria-hidden="true" className="size-5 shrink-0 text-info" />
          <div>
            <h3 className="font-semibold">Saque solicitado</h3>
            <p className="text-mini">
              {dia === hoje && "Hoje, "}
              {dataCurta(dia)}, às {hora(saque.pedido_em)}
            </p>
          </div>
        </div>
        <Selo tom="info">Aguardando pagamento</Selo>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-cartao border border-borda-suave bg-rebaixado p-4">
        <ScanLine aria-hidden="true" className="size-5 shrink-0 text-principal" />
        <div className="min-w-0 flex-1">
          <p className="text-mini text-apoio">Chave Pix cadastrada pelo parceiro</p>
          <p className="font-semibold break-all text-forte">{saque.pix_chave}</p>
        </div>
        <BotaoCopiar texto={saque.pix_chave} className="max-sm:w-full">
          Copiar chave
        </BotaoCopiar>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-corpo">Valor deste saque</p>
          <p className="text-mini text-apoio">
            {contar(saque.vendas, "venda liberada", "vendas liberadas")}
          </p>
        </div>
        <p className="text-titulo font-bold whitespace-nowrap text-forte">
          {reais(saque.valor_centavos)}
        </p>
      </div>
      <Carregado consulta={consulta} espera={<Esqueleto className="h-48" />}>
        {(linhas) => (
          <ul aria-label="Vendas deste saque" className="text-corpo">
            {linhas.map((v) => (
              <li
                key={v.numero}
                className="flex items-center justify-between gap-4 border-t border-borda-suave py-3 last:border-b"
              >
                <div className="min-w-0">
                  <p className="text-forte">
                    <span className="font-semibold">{v.plano_nome}</span> · pagou{" "}
                    {reais(v.total_centavos)}
                  </p>
                  <p className="text-mini text-apoio">
                    {dataCurta(v.confirmado_em)} · {v.codigo}
                  </p>
                </div>
                <strong className="whitespace-nowrap text-forte">{reais(v.bonus_centavos)}</strong>
              </li>
            ))}
          </ul>
        )}
      </Carregado>
      {noPrazo(parceiro)}
      <Recusado erro={erro} />
      <Botao variante="principal" grande disabled={fazendo} onClick={() => pagar()}>
        <Check aria-hidden="true" className="size-5" />
        {fazendo ? "Marcando como pago" : "Pagamento efetuado"}
      </Botao>
      <p className="text-center text-mini text-pretty text-apoio">
        Faça o Pix de {reais(saque.valor_centavos)} pelo app do seu banco e depois marque aqui.{" "}
        {saque.vendas === 1 ? "A venda passa" : `As ${vendas} passam`} para Recebido e o repasse
        aparece no painel do parceiro. Nesta demonstração, não faça Pix nenhum.
      </p>
    </>
  );
}

type Edicao = {
  parceiro: ParceiroDoPainel;
  planos: PlanoDoPainel[];
  aoFechar: () => void;
  aoConvidar?: () => void;
};

const Editar = ({ aberto, ...edicao }: Edicao & { aberto: boolean }) => (
  <Dialogo aberto={aberto} titulo={`Editar ${edicao.parceiro.nome}`} aoFechar={edicao.aoFechar}>
    <FormularioDeEdicao {...edicao} />
  </Dialogo>
);

function FormularioDeEdicao({ parceiro, planos: dosPlanos, aoFechar, aoConvidar }: Edicao) {
  const [valor, setValor] = useState<Condicoes>({
    desconto: String(parceiro.desconto_pct),
    bonus: String(parceiro.bonus_pct),
    ativo: parceiro.cupom_ativo,
  });
  const [{ fazendo, erro }, salvar] = useAcao(async () => {
    await mudar_parceiro(parceiro.id, lerCondicoes(valor));
    aoFechar();
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-5 p-1"
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        salvar();
      }}
    >
      <CamposDoCupom valor={valor} aoMudar={setValor} planos={dosPlanos} />
      <p className="text-mini text-apoio">
        O que mudar vale para os próximos pedidos. As vendas já feitas ficam como estão.
      </p>
      {aoConvidar && (
        <Botao onClick={aoConvidar}>
          <KeyRound aria-hidden="true" className="size-4.5" />
          Esqueceu a senha: gerar link novo
        </Botao>
      )}
      <Recusado erro={erro} />
      <div className="flex justify-end gap-3">
        <Botao onClick={aoFechar}>Voltar</Botao>
        <Botao type="submit" variante="principal" disabled={fazendo}>
          {fazendo ? "Salvando" : "Salvar"}
        </Botao>
      </div>
    </form>
  );
}
