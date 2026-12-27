"use client";

import { Check, CircleDollarSign, Clock, LogOut, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { EntrarComo } from "@/components/demonstracao/entrar-como";
import { BotaoWhatsapp } from "@/components/demonstracao/mensagem-whatsapp";
import { Acesso } from "@/components/painel/acesso";
import { Avatar } from "@/components/ui/avatar";
import { Aviso } from "@/components/ui/aviso";
import { Botao } from "@/components/ui/botao";
import { BotaoCopiar } from "@/components/ui/botao-copiar";
import { Campo, Selecao } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Esqueleto } from "@/components/ui/esqueleto";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Indicador } from "@/components/ui/indicador";
import { LinkParaCopiar } from "@/components/ui/link-para-copiar";
import { Marca } from "@/components/ui/marca";
import { Nota } from "@/components/ui/nota";
import { Paginacao } from "@/components/ui/paginacao";
import { Passos } from "@/components/ui/passos";
import { Quadro } from "@/components/ui/quadro";
import { Selo, type Tom } from "@/components/ui/selo";
import { Tabela } from "@/components/ui/tabela";
import {
  meu_parceiro,
  meu_resumo,
  minhas_vendas,
  type Numeros,
  type Parceiro,
  pedir_saque,
  type Saque,
  sair,
  salvar_chave_pix,
  saques,
  type TipoDePix,
  type Venda,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { linkDoCupom } from "@/lib/enderecos";
import { contar, dataCurta, reais } from "@/lib/formatos";

const ESPACO = "mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-6 pb-16 sm:px-6 lg:pt-9";

const Espera = () => (
  <div className={ESPACO}>
    <Esqueleto className="h-10 w-48" />
    <Esqueleto className="h-60" />
    <Esqueleto className="h-60" />
  </div>
);

export function PainelDoParceiro() {
  return (
    <Acesso de="parceiro" espera={<Espera />}>
      <Painel />
    </Acesso>
  );
}

function Painel() {
  const router = useRouter();
  const consulta = useDados("meu-painel", async () => {
    const [eu, numeros, repasses] = await Promise.all([meu_parceiro(), meu_resumo(), saques()]);
    return { eu, numeros, repasses };
  });
  function aoSair() {
    router.push("/entrar");
    sair();
  }
  return (
    <>
      <header className="border-b border-borda-suave bg-rebaixado">
        <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Marca legenda="Painel do parceiro" />
          <div className="flex items-center gap-2">
            {consulta.dados && (
              <p className="flex items-center gap-2.5 text-corpo font-semibold text-forte max-sm:sr-only">
                <Avatar nome={consulta.dados.eu.nome} />
                {consulta.dados.eu.nome}
              </p>
            )}
            <Botao variante="discreto" className="px-3" onClick={aoSair}>
              <LogOut aria-hidden="true" className="size-4.5" />
              Sair
            </Botao>
          </div>
        </div>
      </header>
      <Carregado consulta={consulta} espera={<Espera />}>
        {({ eu, numeros, repasses }) => <Conteudo eu={eu} n={numeros} repasses={repasses} />}
      </Carregado>
    </>
  );
}

function Conteudo({ eu, n, repasses }: { eu: Parceiro; n: Numeros; repasses: Saque[] }) {
  const aberto = repasses.find((s) => s.situacao === "aguardando");
  const ultimo = repasses.find((s) => s.pago_em);
  return (
    <main className={ESPACO}>
      <div className="grid items-center gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col items-start gap-3">
          <h1 className="text-titulo font-bold tracking-tight">Olá, {eu.nome.split(" ")[0]}</h1>
          <p className="max-w-[55ch] text-pretty text-apoio">
            Aqui você acompanha quem usou o seu cupom, vê o bônus de cada venda e pede o saque.
          </p>
          <EntrarComo quem="dono">
            <Users aria-hidden="true" className="size-4.5" />
            Ver o painel do dono
          </EntrarComo>
        </div>
        <Divulgacao eu={eu} />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
        <Bonus eu={eu} n={n} aberto={aberto} />
        <ChavePix key={`${eu.pix_tipo}:${eu.pix_chave}`} eu={eu} comSaque={Boolean(aberto)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Indicador rotulo="Recebido em 30 dias" valor={reais(n.recebido_centavos)}>
          {ultimo?.pago_em ? `Repasse de ${dataCurta(ultimo.pago_em)}` : "Nenhum repasse ainda"}
        </Indicador>
        <Indicador rotulo="Usaram seu cupom" valor={`${n.usaram}`}>
          Nos últimos 30 dias
        </Indicador>
        <Indicador rotulo="Pagaram e estão ativos" valor={`${n.ativos}`}>
          Só estes geram bônus
        </Indicador>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
        <Vendas total={n.pedidos} />
        <div className="flex flex-col gap-5">
          <Repasses repasses={repasses} />
          <ComoFunciona eu={eu} />
        </div>
      </div>
    </main>
  );
}

function Divulgacao({ eu }: { eu: Parceiro }) {
  const link = linkDoCupom(eu.cupom);
  return (
    <Cartao destaque aria-label="Seu cupom" className="flex flex-col gap-4">
      <div>
        <p className="text-corpo text-apoio">Seu cupom</p>
        <p className="font-mono text-chamada font-bold break-all text-forte">{eu.cupom}</p>
        <p className="text-corpo">
          {eu.desconto_pct > 0 && `${eu.desconto_pct}% de desconto para o cliente · `}
          {eu.bonus_pct}% de bônus para você
        </p>
      </div>
      {!eu.cupom_ativo && (
        <Aviso tom="atencao" titulo="Cupom pausado">
          O dono pausou o seu cupom. Por enquanto ele não vale para compras novas.
        </Aviso>
      )}
      <div className="flex flex-wrap gap-3 max-sm:flex-col">
        <BotaoCopiar texto={eu.cupom}>Copiar cupom</BotaoCopiar>
        <BotaoWhatsapp
          variante="principal"
          mensagem={`Conheça o SofáIPTV, o app que organiza a sua lista de IPTV na TV. Teste 7 dias grátis${eu.desconto_pct > 0 ? ` e ganhe ${eu.desconto_pct}% de desconto` : ""} pelo meu link: ${link.completo}`}
        >
          Compartilhar no WhatsApp
        </BotaoWhatsapp>
      </div>
      <LinkParaCopiar rotulo="Seu link de divulgação" {...link} />
      <p className="text-mini text-pretty text-apoio">
        Quem abre o seu link já chega com o cupom aplicado. Quem não abriu digita o cupom no
        celular, na hora de pagar.
      </p>
    </Cartao>
  );
}

const Valor = ({
  rotulo,
  valor,
  children,
}: {
  rotulo: string;
  valor: string;
  children: ReactNode;
}) => (
  <div className="min-w-0">
    <dt className="text-corpo text-apoio">{rotulo}</dt>
    <dd>
      <span className="block text-secao font-bold whitespace-nowrap text-forte sm:text-titulo">
        {valor}
      </span>
      <span className="text-mini text-apoio">{children}</span>
    </dd>
  </div>
);

function Bonus({ eu, n, aberto }: { eu: Parceiro; n: Numeros; aberto?: Saque }) {
  const [pedido, setPedido] = useState<string | null>(null);
  const [{ fazendo, erro }, pedir] = useAcao(async () => {
    const { valor_centavos } = await pedir_saque();
    setPedido(reais(valor_centavos));
  });
  const motivo = aberto
    ? "Você já tem um saque esperando pagamento."
    : n.disponivel_centavos === 0
      ? "Ainda não há bônus liberado para sacar."
      : eu.pix_chave
        ? null
        : "Cadastre a sua chave Pix para pedir o saque.";
  return (
    <Cartao destaque aria-labelledby="bonus" className="flex flex-col gap-4">
      <h2 id="bonus" className="text-destaque font-semibold">
        Seu bônus
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <dl className="grid grid-cols-2 gap-5 sm:gap-8">
          <Valor rotulo="Bônus a receber" valor={reais(n.a_receber_centavos)}>
            {reais(n.no_prazo_centavos)} ainda no prazo de 10 dias
          </Valor>
          <Valor rotulo="Disponível para saque" valor={reais(n.disponivel_centavos)}>
            {contar(n.disponivel_vendas, "venda liberada", "vendas liberadas")}
          </Valor>
        </dl>
        <Botao
          variante="principal"
          className="max-sm:w-full"
          disabled={fazendo || motivo !== null}
          onClick={() => pedir()}
        >
          <CircleDollarSign aria-hidden="true" className="size-4.5" />
          {fazendo ? "Pedindo o saque" : "Solicitar saque"}
        </Botao>
      </div>
      {motivo && !(pedido && aberto) && (
        <p id="motivo" className="text-corpo text-texto">
          {motivo}
        </p>
      )}
      <Recusado erro={erro} />
      {pedido && aberto && (
        <Aviso tom="certo" titulo={`Saque de ${pedido} pedido`}>
          Agora é com o dono: ele faz o Pix para a sua chave e marca como pago.
        </Aviso>
      )}
      <p className="border-t border-borda-suave pt-4 text-mini text-pretty text-apoio">
        Cada bônus fica disponível para saque 10 dias depois que o pagamento é confirmado.
        {n.libera_primeiro && ` O próximo libera em ${dataCurta(n.libera_primeiro)}.`}
      </p>
    </Cartao>
  );
}

const TIPOS: { valor: TipoDePix; titulo: string; exemplo: string }[] = [
  { valor: "email", titulo: "E-mail", exemplo: "nome@example.com" },
  { valor: "celular", titulo: "Celular", exemplo: "(00) 90000-0000" },
  { valor: "cpf", titulo: "CPF", exemplo: "000.000.000-00" },
  { valor: "cnpj", titulo: "CNPJ", exemplo: "00.000.000/0000-00" },
  {
    valor: "aleatoria",
    titulo: "Aleatória",
    exemplo: "00000000-0000-4000-8000-000000000000",
  },
];

function ChavePix({ eu, comSaque }: { eu: Parceiro; comSaque: boolean }) {
  const [tipo, setTipo] = useState<TipoDePix>(eu.pix_tipo ?? "email");
  const [chave, setChave] = useState(eu.pix_chave ?? "");
  const [{ fazendo, erro }, salvar] = useAcao(() => salvar_chave_pix(tipo, chave));
  const salva = eu.pix_chave !== null && eu.pix_tipo === tipo && eu.pix_chave === chave;
  return (
    <Cartao aria-labelledby="chave-pix" className="flex flex-col gap-4">
      <div>
        <h2 id="chave-pix" className="text-destaque font-semibold">
          Sua chave Pix
        </h2>
        <p className="text-mini text-apoio">
          O seu bônus é enviado para esta chave. É você quem cadastra e confere.
        </p>
      </div>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(evento: FormEvent) => {
          evento.preventDefault();
          salvar();
        }}
      >
        <Selecao
          rotulo="Tipo de chave"
          opcoes={TIPOS}
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value as TipoDePix);
            setChave("");
          }}
        />
        <Campo
          rotulo="Chave"
          placeholder={TIPOS.find((t) => t.valor === tipo)?.exemplo}
          ajuda="Não digite uma chave sua de verdade: esta é uma demonstração."
          autoComplete="off"
          spellCheck={false}
          maxLength={77}
          value={chave}
          onChange={(e) => setChave(e.target.value)}
        />
        <Recusado erro={erro} />
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p role="status" className="flex items-center gap-2 text-mini">
            {salva && (
              <>
                <Check aria-hidden="true" className="size-4 text-certo" />
                Chave salva
              </>
            )}
          </p>
          <Botao type="submit" disabled={fazendo || salva || !chave.trim()}>
            {fazendo ? "Salvando" : "Salvar chave"}
          </Botao>
        </div>
      </form>
      {comSaque && (
        <p className="text-mini text-apoio">
          Se trocar agora, o saque que está esperando também vai para a chave nova.
        </p>
      )}
    </Cartao>
  );
}

const POR_PAGINA = 9;

function situacao(v: Venda): { tom: Tom; texto: string } {
  return {
    nao_pago: { tom: "neutro", texto: "Não pago" } as const,
    esperando_cliente: { tom: "neutro", texto: "Esperando o cliente" } as const,
    recebido: { tom: "certo", texto: "Recebido" } as const,
    aguardando_pagamento: { tom: "info", texto: "Saque pedido" } as const,
    disponivel: { tom: "atencao", texto: "Disponível" } as const,
    libera_em: {
      tom: "neutro",
      texto: v.libera_em ? `Libera em ${dataCurta(v.libera_em)}` : "No prazo",
    } as const,
  }[v.situacao];
}

const Situacao = (v: Venda) => {
  const { tom, texto } = situacao(v);
  return <Selo tom={tom}>{texto}</Selo>;
};

function Vendas({ total }: { total: number }) {
  const [pagina, setPagina] = useState(0);
  const consulta = useDados(`minhas-vendas:${pagina}`, () =>
    minhas_vendas(POR_PAGINA, pagina * POR_PAGINA),
  );
  return (
    <Quadro
      estreita
      rotulo="Quem usou o seu cupom"
      alto={
        <div className="tabela:py-4">
          <h2 className="text-destaque font-semibold">Quem usou o seu cupom</h2>
          <p className="text-mini text-pretty text-apoio">
            O bônus entra quando o pagamento é confirmado e fica disponível para saque 10 dias
            depois. Pedido não pago não gera bônus.
          </p>
        </div>
      }
      rodape={
        total > 0 && (
          <Paginacao
            pagina={pagina}
            porPagina={POR_PAGINA}
            total={total}
            texto="pedidos dos últimos 30 dias"
            aoMudar={setPagina}
          />
        )
      }
    >
      <Carregado consulta={consulta} espera={<Esqueleto className="m-5 h-96" />}>
        {(linhas) =>
          linhas.length ? (
            <Tabela
              estreita
              legenda="Quem usou o seu cupom"
              linhas={linhas}
              chave={(v) => String(v.numero)}
              colunas={[
                { id: "data", titulo: "Data", celula: (v) => dataCurta(v.criado_em) },
                {
                  id: "tv",
                  titulo: "TV",
                  celula: (v) => <span className="whitespace-nowrap">{v.tv}</span>,
                },
                { id: "plano", titulo: "Plano", celula: (v) => v.plano },
                {
                  id: "valor",
                  titulo: "Valor",
                  direita: true,
                  celula: (v) => (
                    <span className="whitespace-nowrap">{reais(v.total_centavos)}</span>
                  ),
                },
                { id: "bonus", titulo: "Seu bônus", direita: true, celula: BonusDaVenda },
                { id: "situacao", titulo: "Situação", celula: Situacao },
              ]}
              cartao={(v) => (
                <div className="flex flex-col gap-1 text-mini text-apoio">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-corpo font-semibold text-forte">
                      {v.plano} · {reais(v.total_centavos)}
                    </p>
                    {Situacao(v)}
                  </div>
                  <p>
                    {dataCurta(v.criado_em)} · TV {v.tv}
                  </p>
                  <p>Seu bônus: {BonusDaVenda(v)}</p>
                </div>
              )}
            />
          ) : (
            <div className="tabela:p-5">
              <EstadoVazio icone={Users} titulo="Ninguém usou o seu cupom ainda">
                Compartilhe o seu link. Cada pedido feito com ele aparece aqui.
              </EstadoVazio>
            </div>
          )
        }
      </Carregado>
    </Quadro>
  );
}

const BonusDaVenda = (v: Venda) =>
  v.bonus_centavos === null ? (
    "—"
  ) : (
    <strong className="whitespace-nowrap text-forte">{reais(v.bonus_centavos)}</strong>
  );

function Repasses({ repasses }: { repasses: Saque[] }) {
  return (
    <Cartao aria-labelledby="repasses" className="flex flex-col gap-3">
      <h2 id="repasses" className="text-destaque font-semibold">
        Seus repasses
      </h2>
      <ul>
        {repasses.map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-borda-suave py-3"
          >
            <div>
              <p className="font-semibold text-forte">{reais(s.valor_centavos)}</p>
              <p className="text-mini text-apoio">
                {dataCurta(s.pago_em ?? s.pedido_em)} · {contar(s.vendas, "venda", "vendas")}
              </p>
            </div>
            {s.pago_em ? (
              <Selo tom="certo">Pago por Pix</Selo>
            ) : (
              <Selo tom="info">Aguardando pagamento</Selo>
            )}
          </li>
        ))}
      </ul>
      <Nota icone={Clock}>
        O saque que você pede aparece aqui e muda para pago quando o Pix for enviado.
      </Nota>
    </Cartao>
  );
}

const ComoFunciona = ({ eu }: { eu: Parceiro }) => (
  <Cartao aria-labelledby="como" className="flex flex-col gap-4">
    <h2 id="como" className="text-destaque font-semibold">
      Como funciona
    </h2>
    <Passos
      passos={[
        { id: "teste", texto: "O cliente instala o SofáIPTV na TV e testa grátis." },
        {
          id: "cupom",
          texto: `Quem abre o seu link já chega com o cupom ${eu.cupom} aplicado${eu.desconto_pct > 0 ? ` e ganha ${eu.desconto_pct}% de desconto` : ""}. Quem não abriu o link digita o cupom na hora de pagar.`,
        },
        {
          id: "bonus",
          texto: `Quando o pagamento é confirmado, você ganha ${eu.bonus_pct}% do valor pago. Vale na primeira compra de cada TV.`,
        },
        {
          id: "saque",
          texto:
            "Dez dias depois, o bônus fica disponível. Você pede o saque e recebe por Pix na sua chave.",
        },
      ]}
    />
  </Cartao>
);
