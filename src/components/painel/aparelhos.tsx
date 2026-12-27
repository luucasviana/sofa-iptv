"use client";

import { Ellipsis, Plus, SearchX } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useDeferredValue, useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { BotaoWhatsapp } from "@/components/demonstracao/mensagem-whatsapp";
import { Cabecalho } from "@/components/painel/cabecalho";
import { FiltrosDeVenda } from "@/components/painel/filtros";
import { EsperaDoPainel, usePainel } from "@/components/painel/moldura";
import { Aviso } from "@/components/ui/aviso";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Campo, CampoBusca } from "@/components/ui/campo";
import { Dialogo } from "@/components/ui/dialogo";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Ficha } from "@/components/ui/ficha";
import { Filtro } from "@/components/ui/filtro";
import { Opcao } from "@/components/ui/opcao";
import { Paginacao } from "@/components/ui/paginacao";
import { Quadro } from "@/components/ui/quadro";
import { Selo, type Tom } from "@/components/ui/selo";
import { type Coluna, Tabela } from "@/components/ui/tabela";
import {
  type AparelhoDoPainel,
  type GrupoDeAparelhos,
  liberar_aparelho,
  type Plano,
  painel_aparelhos,
  planos,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import {
  celular,
  celularEscondido,
  contar,
  data,
  diaIso,
  digitarCodigo,
  maiuscula,
  quando,
} from "@/lib/formatos";
import { DURACAO, NOME_DO_PLANO } from "@/lib/planos";

const POR_PAGINA = 10;

type Grupo = Exclude<GrupoDeAparelhos, "novo">;

const GRUPOS: { valor: Grupo; titulo: string }[] = [
  { valor: "todos", titulo: "Todos" },
  { valor: "ativo", titulo: "Ativos" },
  { valor: "em_teste", titulo: "Em teste" },
  { valor: "vence_em_7_dias", titulo: "Vencem em 7 dias" },
  { valor: "vencido", titulo: "Vencidos" },
  { valor: "teste_encerrado", titulo: "Teste encerrado" },
];

export function Aparelhos() {
  const { hoje } = usePainel();
  const doLink = useSearchParams().get("grupo");
  const [grupo, setGrupo] = useState<Grupo>(
    GRUPOS.find((g) => g.valor === doLink)?.valor ?? "todos",
  );
  const [plano, setPlano] = useState("");
  const [cupom, setCupom] = useState("");
  const [busca, setBusca] = useState("");
  const buscaCalma = useDeferredValue(busca);
  const [pagina, setPagina] = useState(0);
  const [liberando, setLiberando] = useState<string | null>(null);
  const [vendo, setVendo] = useState<AparelhoDoPainel | null>(null);
  const [feito, setFeito] = useState<string | null>(null);

  const consulta = useDados(
    `aparelhos:${[grupo, plano, cupom, buscaCalma, pagina].join("|")}`,
    () =>
      painel_aparelhos({
        grupo,
        plano,
        cupom,
        busca: buscaCalma,
        limite: POR_PAGINA,
        pular: pagina * POR_PAGINA,
      }),
  );

  const filtrar =
    <V,>(mudar: (valor: V) => void) =>
    (valor: V) => {
      mudar(valor);
      setPagina(0);
    };
  const acoes = { aoLiberar: setLiberando, aoVer: setVendo };

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Aparelhos"
        texto="Cada TV entra aqui sozinha quando abre o app pela primeira vez."
      >
        <Botao variante="principal" onClick={() => setLiberando("")}>
          <Plus aria-hidden="true" className="size-4.5" />
          Liberar aparelho
        </Botao>
      </Cabecalho>
      {feito && <Aviso tom="certo" titulo={feito} />}
      <div className="grid grid-cols-2 gap-3 xl:flex">
        <CampoBusca
          rotulo="Buscar pelo código da TV ou pelo WhatsApp"
          placeholder="Código da TV ou WhatsApp"
          className="max-xl:col-span-2 xl:flex-1"
          value={busca}
          onChange={(e) => filtrar(setBusca)(e.target.value)}
        />
        <FiltrosDeVenda
          plano={plano}
          cupom={cupom}
          aoMudarPlano={filtrar(setPlano)}
          aoMudarCupom={filtrar(setCupom)}
        />
      </div>
      <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
        {({ linhas, contagem }) => (
          <Quadro
            rotulo="Lista de aparelhos"
            alto={
              <Filtro
                rotulo="Situação"
                valor={grupo}
                aoMudar={filtrar(setGrupo)}
                opcoes={GRUPOS.map((g) => ({ ...g, contagem: contagem?.[g.valor] ?? 0 }))}
              />
            }
            rodape={
              <Paginacao
                pagina={pagina}
                porPagina={POR_PAGINA}
                total={contagem?.[grupo] ?? 0}
                texto="aparelhos"
                aoMudar={setPagina}
              />
            }
          >
            {linhas.length ? (
              <Tabela
                legenda="Lista de aparelhos"
                linhas={linhas}
                chave={(a) => a.codigo}
                colunas={[
                  ...COLUNAS(hoje),
                  {
                    id: "acoes",
                    titulo: "Ações",
                    direita: true,
                    celula: (a) => <Acao aparelho={a} hoje={hoje} {...acoes} />,
                  },
                ]}
                cartao={(a) => (
                  <div className="flex flex-1 flex-col gap-1 text-mini text-apoio">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-corpo font-semibold text-forte">{a.codigo}</p>
                      <Situacao aparelho={a} />
                    </div>
                    <p className="text-corpo text-texto">
                      {nomeDoPlano(a)} · {validade(a, hoje)}
                    </p>
                    {a.pedido_aberto && <p className="text-atencao">{aConfirmar(a)}</p>}
                    <p>
                      {a.cliente_whatsapp ? celularEscondido(a.cliente_whatsapp) : "Sem WhatsApp"} ·{" "}
                      {a.cupom ? `cupom ${a.cupom}` : "sem cupom"}
                    </p>
                    <p>
                      Último acesso: {a.ultimo_acesso ? quando(a.ultimo_acesso, hoje) : "nunca"}
                    </p>
                    <div className="mt-auto flex flex-col pt-2.5">
                      <Acao aparelho={a} hoje={hoje} {...acoes} porExtenso />
                    </div>
                  </div>
                )}
              />
            ) : (
              <div className="tabela:p-5">
                <EstadoVazio icone={SearchX} titulo="Nenhum aparelho com este filtro">
                  Confira o código ou tire o filtro.
                </EstadoVazio>
              </div>
            )}
          </Quadro>
        )}
      </Carregado>
      <Liberar
        key={liberando}
        codigo={liberando}
        aoFechar={() => setLiberando(null)}
        aoLiberar={(texto) => {
          setFeito(texto);
          setLiberando(null);
        }}
      />
      <Dialogo
        aberto={vendo !== null}
        titulo={`TV ${vendo?.codigo ?? ""}`}
        aoFechar={() => setVendo(null)}
        acoes={<Botao onClick={() => setVendo(null)}>Fechar</Botao>}
      >
        {vendo && <Detalhes aparelho={vendo} hoje={hoje} />}
      </Dialogo>
    </div>
  );
}

function situacao({ situacao: s, vence_em_7_dias, dias_restantes: dias }: AparelhoDoPainel): {
  tom: Tom;
  texto: string;
} {
  if (vence_em_7_dias) {
    return {
      tom: "atencao",
      texto: dias ? `Vence em ${contar(dias, "dia", "dias")}` : "Vence hoje",
    };
  }
  return {
    novo: { tom: "neutro", texto: "Sem lista ainda" } as const,
    ativo: { tom: "certo", texto: "Ativo" } as const,
    em_teste: { tom: "info", texto: "Em teste" } as const,
    vencido: { tom: "erro", texto: "Vencido" } as const,
    teste_encerrado: { tom: "neutro", texto: "Teste encerrado" } as const,
  }[s];
}

const Situacao = ({ aparelho }: { aparelho: AparelhoDoPainel }) => {
  const { tom, texto } = situacao(aparelho);
  return <Selo tom={tom}>{texto}</Selo>;
};

const nomeDoPlano = (a: AparelhoDoPainel) =>
  a.plano_nome ?? (a.situacao === "novo" ? "Sem plano" : "Teste grátis");

const aConfirmar = (a: AparelhoDoPainel) =>
  a.pedido_aberto_renovacao
    ? "Renovação a confirmar"
    : `${a.pedido_aberto_plano ? NOME_DO_PLANO[a.pedido_aberto_plano] : "Pedido"} a confirmar`;

function validade(a: AparelhoDoPainel, hoje: string) {
  if (!a.valido_ate) return a.plano ? "sem data de fim" : "ainda não começou";
  const dia = data(a.valido_ate);
  if (a.situacao === "vencido") return `venceu em ${dia}`;
  if (a.situacao === "teste_encerrado") return `acabou em ${dia}`;
  return `até ${diaIso(a.valido_ate) === hoje ? "hoje" : dia}`;
}

const COLUNAS = (hoje: string): Coluna<AparelhoDoPainel>[] => [
  {
    id: "aparelho",
    titulo: "Aparelho",
    celula: (a) => <span className="whitespace-nowrap text-forte">{a.codigo}</span>,
  },
  { id: "situacao", titulo: "Situação", celula: (a) => <Situacao aparelho={a} /> },
  {
    id: "plano",
    titulo: "Plano",
    celula: (a) => (
      <span className="leading-tight text-forte">
        {nomeDoPlano(a)}
        {a.pedido_aberto && <span className="block text-mini text-apoio">{aConfirmar(a)}</span>}
      </span>
    ),
  },
  {
    id: "validade",
    titulo: "Válido até",
    celula: (a) => (a.valido_ate ? data(a.valido_ate) : a.plano ? "Sem data de fim" : "—"),
  },
  {
    id: "cliente",
    titulo: "Cliente",
    celula: (a) => (
      <span className="whitespace-nowrap">
        {a.cliente_whatsapp ? celularEscondido(a.cliente_whatsapp) : "—"}
      </span>
    ),
  },
  { id: "cupom", titulo: "Cupom", celula: (a) => a.cupom ?? "—" },
  {
    id: "acesso",
    titulo: "Último acesso",
    celula: (a) => (a.ultimo_acesso ? maiuscula(quando(a.ultimo_acesso, hoje)) : "Nunca"),
  },
];

/** O que faz sentido fazer com cada TV: conferir o pedido, lembrar, liberar ou só ver os dados. */
function Acao({
  aparelho: a,
  hoje,
  aoLiberar,
  aoVer,
  porExtenso,
}: {
  aparelho: AparelhoDoPainel;
  hoje: string;
  aoLiberar: (codigo: string) => void;
  aoVer: (aparelho: AparelhoDoPainel) => void;
  porExtenso?: boolean;
}) {
  if (a.pedido_aberto) {
    return <BotaoLink href={`/painel/pedidos?pedido=${a.pedido_aberto}`}>Ver pedido</BotaoLink>;
  }
  if ((a.situacao === "vencido" || a.vence_em_7_dias) && a.cliente_whatsapp && a.cliente_nome) {
    return (
      <BotaoWhatsapp
        variante="realce"
        para={{ nome: a.cliente_nome, whatsapp: a.cliente_whatsapp }}
        mensagem={`Olá, ${a.cliente_nome}! O seu plano ${a.plano_nome} do SofáIPTV ${validade(a, hoje).replace("até", "vale até")}. Para renovar, abra sofaiptv.com.br/assinar no celular e use o código ${a.codigo}.`}
      >
        {porExtenso ? "Lembrar no WhatsApp" : "Lembrar"}
      </BotaoWhatsapp>
    );
  }
  if (a.situacao !== "ativo") {
    return (
      <Botao onClick={() => aoLiberar(a.codigo)}>{porExtenso ? "Liberar acesso" : "Liberar"}</Botao>
    );
  }
  return porExtenso ? (
    <Botao onClick={() => aoVer(a)}>Ver os dados</Botao>
  ) : (
    <Botao soIcone aria-label={`Ver os dados da TV ${a.codigo}`} onClick={() => aoVer(a)}>
      <Ellipsis aria-hidden="true" className="size-4.5" />
    </Botao>
  );
}

const Detalhes = ({ aparelho: a, hoje }: { aparelho: AparelhoDoPainel; hoje: string }) => (
  <Ficha
    dados={[
      { rotulo: "Situação", valor: situacao(a).texto },
      { rotulo: "Plano", valor: nomeDoPlano(a) },
      { rotulo: "Validade", valor: maiuscula(validade(a, hoje)) },
      { rotulo: "Cliente", valor: a.cliente_nome ?? "—" },
      { rotulo: "WhatsApp", valor: a.cliente_whatsapp ? celular(a.cliente_whatsapp) : "—" },
      { rotulo: "Cupom", valor: a.cupom ?? "—" },
      {
        rotulo: "Último acesso",
        valor: a.ultimo_acesso ? maiuscula(quando(a.ultimo_acesso, hoje)) : "Nunca",
      },
    ]}
  />
);

/** Cortesia do dono: a TV ganha o plano sem pagamento, então não entra no faturamento. */
function Liberar({
  codigo,
  aoFechar,
  aoLiberar,
}: {
  codigo: string | null;
  aoFechar: () => void;
  aoLiberar: (texto: string) => void;
}) {
  const [digitado, setDigitado] = useState(codigo ?? "");
  const [plano, setPlano] = useState<Plano>("mensal");
  const { dados } = useDados("planos", planos);
  const [{ fazendo, erro }, liberar] = useAcao(async () => {
    const fim = await liberar_aparelho(digitado, plano);
    aoLiberar(
      `TV ${digitado} liberada no plano ${NOME_DO_PLANO[plano]}${fim ? ` até ${data(fim)}` : ", sem data de fim"}`,
    );
  });
  return (
    <Dialogo
      aberto={codigo !== null}
      titulo="Liberar aparelho"
      aoFechar={aoFechar}
      acoes={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao
            type="submit"
            form="liberar"
            variante="principal"
            disabled={fazendo || digitado.length < 17}
          >
            {fazendo ? "Liberando" : "Liberar a TV"}
          </Botao>
        </>
      }
    >
      <form
        id="liberar"
        noValidate
        className="flex flex-col gap-4 p-1"
        onSubmit={(evento: FormEvent) => {
          evento.preventDefault();
          liberar();
        }}
      >
        <p className="text-corpo">
          A TV ganha o plano sem pagamento. Não conta como venda e não gera bônus.
        </p>
        <Campo
          rotulo="Código da TV"
          placeholder="00:00:00:00:00:00"
          ajuda="Aparece na TV, em Configurações."
          autoComplete="off"
          spellCheck={false}
          value={digitado}
          onChange={(e) => setDigitado(digitarCodigo(e.target.value))}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-corpo text-apoio">Plano</legend>
          {(dados ?? []).map((p) => (
            <Opcao
              key={p.codigo}
              name="plano-liberado"
              titulo={p.nome}
              detalhe={p.codigo === "vitalicio" ? "Sem data de fim" : DURACAO[p.codigo]}
              checked={plano === p.codigo}
              onChange={() => setPlano(p.codigo)}
            />
          ))}
        </fieldset>
        <Recusado erro={erro} />
      </form>
    </Dialogo>
  );
}
