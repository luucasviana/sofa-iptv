"use client";

import { Tv as IconeTv, List, Smartphone } from "lucide-react";
import { useEffect } from "react";
import { ligarTv } from "@/components/cliente/tv";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Esqueleto } from "@/components/ui/esqueleto";
import { Marca } from "@/components/ui/marca";
import { Nota } from "@/components/ui/nota";
import { Etiqueta } from "@/components/ui/opcao";
import { classes } from "@/lib/classes";
import {
  abrir_app,
  lista_carregada,
  type Ofertas,
  ofertas,
  type ResumoDaTv,
  situacao_tv,
  type Tv,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { useMemoria, useNoNavegador } from "@/lib/demonstracao/use-memoria";
import { contar, data, reais } from "@/lib/formatos";

/** Faz o papel da TV do cliente: mostra o código e a chave, e reage ao que ele faz no celular. */
export function TelaDaTv() {
  const { tv } = useMemoria();
  const noNavegador = useNoNavegador();
  const [{ erro, fazendo }, ligar] = useAcao(ligarTv);

  // biome-ignore lint/correctness/useExhaustiveDependencies: liga uma vez, quando ainda não há TV
  useEffect(() => {
    if (noNavegador && !tv) ligar();
  }, [noNavegador, tv]);

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-2.5 text-corpo text-apoio">
          <IconeTv aria-hidden="true" className="size-5 shrink-0 text-principal" />
          Esta página faz o papel da TV do cliente.
        </p>
        <Botao disabled={fazendo} onClick={() => ligar()}>
          Ligar outra TV
        </Botao>
      </div>
      <Recusado erro={erro}>
        <Botao className="mt-3" onClick={() => ligar()}>
          Tentar de novo
        </Botao>
      </Recusado>
      {tv ? <Ligada key={tv.codigo} tv={tv} /> : !erro && <Espera />}
    </main>
  );
}

const Espera = () => (
  <div
    aria-busy="true"
    className="grid gap-8 rounded-painel border border-borda bg-rebaixado p-5 sm:p-8 lg:p-12"
  >
    <Esqueleto className="h-9 w-40" />
    <Esqueleto className="h-14 w-3/4" />
    <Esqueleto className="h-24 w-full" />
    <Esqueleto className="h-14 w-60" />
  </div>
);

function Ligada({ tv }: { tv: Tv }) {
  const consulta = useDados(`tela:${tv.codigo}`, async () => {
    const [resumo, oferta] = await Promise.all([situacao(tv), ofertas()]);
    return { resumo, oferta };
  });
  return (
    <Carregado consulta={consulta} espera={<Espera />}>
      {({ resumo, oferta }) => <Tela tv={tv} resumo={resumo} oferta={oferta} />}
    </Carregado>
  );
}

const jaAbriu = new Set<string>();

/** Como o app: apresenta-se ao abrir e, se chegou lista nova, avisa que carregou. */
async function situacao(tv: Tv): Promise<ResumoDaTv> {
  let resumo: ResumoDaTv;
  if (jaAbriu.has(tv.codigo)) {
    resumo = await situacao_tv(tv);
  } else {
    jaAbriu.add(tv.codigo);
    resumo = await abrir_app(tv);
  }
  return resumo.lista && !resumo.lista.carregada_em ? lista_carregada(tv) : resumo;
}

function textos({ situacao, dias_restantes: dias, assinatura, teste, lista }: ResumoDaTv) {
  const assinar = "Aponte o celular para o código, escolha um plano e pague com Pix.";
  switch (situacao) {
    case "ativo":
      return {
        aviso: "Assinatura",
        titulo: "Assinatura ativa!",
        texto: `Plano ${assinatura.nome} · ${assinatura.fim ? `válido até ${data(assinatura.fim)}` : "sem data de fim"}. Obrigado por assinar o SofáIPTV. Bom filme!`,
      };
    case "em_teste":
      return {
        aviso: "Teste grátis",
        titulo: dias
          ? `${dias === 1 ? "Falta" : "Faltam"} ${contar(dias, "dia", "dias")} do seu teste`
          : "O seu teste termina hoje",
        texto: `Para continuar assistindo depois, assine pelo celular. Leva menos de 1 minuto e o pagamento é por Pix.${teste ? ` O teste termina em ${data(teste.fim)}.` : ""}`,
      };
    case "teste_encerrado":
      return {
        aviso: "Teste grátis",
        titulo: "Seu teste grátis terminou",
        texto: `Para continuar assistindo: ${assinar.charAt(0).toLowerCase()}${assinar.slice(1)}`,
      };
    case "vencido":
      return {
        aviso: "Assinatura",
        titulo: "Seu plano venceu",
        texto: `O plano ${assinatura.nome} valeu até ${assinatura.fim ? data(assinatura.fim) : ""}. ${assinar}`,
      };
    default:
      return lista
        ? { aviso: "Bem-vindo", titulo: "Assine para assistir", texto: assinar }
        : {
            aviso: "Bem-vindo",
            titulo: "Cadastre a sua lista pelo celular",
            texto:
              "O teste grátis começa a contar quando a lista carregar. Se preferir, dá para assinar agora.",
          };
  }
}

function Tela({ tv, resumo, oferta }: { tv: Tv; resumo: ResumoDaTv; oferta: Ofertas }) {
  const { aviso, titulo, texto } = textos(resumo);
  const ativa = resumo.situacao === "ativo";
  const semLista = !resumo.lista;
  return (
    <>
      <section
        aria-label="Tela da TV"
        className="flex flex-col gap-7 rounded-painel border border-borda bg-rebaixado p-5 shadow-tela sm:p-8 lg:p-12"
      >
        <Marca />
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className="text-corpo font-semibold text-principal">{aviso}</p>
          <h1 className="text-abre font-bold tracking-tight">{titulo}</h1>
          <p className="max-w-[60ch] text-destaque text-pretty text-texto">{texto}</p>
        </div>
        {!ativa && (
          <ul aria-label="Planos" className="grid gap-4 md:grid-cols-3">
            {oferta.planos.map((plano) => (
              <li
                key={plano.codigo}
                className={classes(
                  "relative flex items-center justify-between gap-3 rounded-cartao border p-4 md:flex-col md:items-start md:gap-1",
                  plano.destaque
                    ? "border-principal bg-principal-fundo"
                    : "border-borda bg-superficie",
                )}
              >
                {plano.destaque && (
                  <Etiqueta className="absolute -top-3 right-3">Mais vantajoso</Etiqueta>
                )}
                <span className="text-corpo text-apoio">{plano.nome}</span>
                <span className="text-secao font-bold text-forte">
                  {reais(plano.preco_centavos)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          {[
            { rotulo: "Site", valor: oferta.pagina_assinatura },
            { rotulo: "Código da TV", valor: tv.codigo },
            { rotulo: "Chave", valor: tv.chave },
          ].map(({ rotulo, valor }) => (
            <div key={rotulo}>
              <dt className="text-corpo text-discreto">{rotulo}</dt>
              <dd className="text-secao font-bold break-all text-forte">{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="no-celular" className="flex flex-col gap-4">
        <h2 id="no-celular" className="text-secao font-semibold">
          O que fazer no celular
        </h2>
        <div className="flex flex-wrap gap-3">
          <BotaoLink
            grande
            variante={ativa || semLista ? "secundario" : "principal"}
            href="/assinar"
            className="max-sm:w-full"
          >
            <Smartphone aria-hidden="true" className="size-5" />
            {ativa ? "Renovar pelo celular" : "Assinar pelo celular"}
          </BotaoLink>
          <BotaoLink
            grande
            variante={semLista ? "principal" : "secundario"}
            href="/lista"
            className="max-sm:w-full"
          >
            <List aria-hidden="true" className="size-5" />
            {semLista ? "Cadastrar a lista" : "Trocar a lista"}
          </BotaoLink>
        </div>
        <Nota>
          No app de verdade, a TV mostra um QR Code e o celular abre a página já com o código dela.
          Aqui, os botões fazem esse caminho.
        </Nota>
      </section>
    </>
  );
}
