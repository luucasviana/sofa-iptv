import {
  Captions,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  List,
  Lock,
  MonitorDown,
  Search,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { APartirDe, PlanosDoSite, TituloDosPlanos } from "@/components/site/precos";
import { TopoDoSite } from "@/components/site/topo";
import { BotaoLink } from "@/components/ui/botao";
import { Cartao } from "@/components/ui/cartao";
import { LinkTexto } from "@/components/ui/link-texto";
import { Marca, Poltrona } from "@/components/ui/marca";
import { MolduraTv } from "@/components/ui/moldura-tv";
import { Selo } from "@/components/ui/selo";
import { classes } from "@/lib/classes";

const APARELHOS = ["Roku", "Android TV", "Google TV", "TV Box"];

const MUDANCAS = [
  {
    antes: "Digitar a lista no controle remoto, letra por letra",
    agora: "Você digita no celular e a TV recebe sozinha.",
  },
  {
    antes: "Menu confuso e em outra língua",
    agora: "Tudo em português e pensado para o controle.",
  },
  {
    antes: "Perder o ponto do filme ou do episódio",
    agora: "O Início mostra onde você parou.",
  },
];

const PASSOS = [
  {
    titulo: "Instale na sua TV",
    texto:
      "Procure por SofáIPTV na loja de apps da TV: Loja de canais na Roku, Google Play no Android TV e no TV Box.",
  },
  {
    titulo: "Cadastre a sua lista",
    texto:
      "A TV mostra um código. Aponte a câmera do celular e digite os dados da lista: usuário e senha, ou o link M3U.",
  },
  {
    titulo: "Assista",
    texto: "A TV carrega tudo sozinha. Os 7 dias grátis começam a contar quando a lista carrega.",
  },
];

const RECURSOS = [
  { icone: Search, texto: "Busca em canais, filmes e séries de uma vez" },
  { icone: Clock, texto: "Continua o filme de onde você parou" },
  { icone: Captions, texto: "Áudio e legenda à sua escolha" },
  { icone: Lock, texto: "Senha para as categorias adultas" },
];

const DUVIDAS = [
  {
    pergunta: "O app já vem com canais?",
    resposta:
      "Não. O SofáIPTV é o player. Os canais, os filmes e as séries vêm da lista que você cadastra.",
  },
  {
    pergunta: "Como funciona o teste grátis?",
    resposta:
      "São 7 dias com tudo liberado. Eles começam a contar quando a sua lista carrega, e você não paga nada antes.",
  },
  {
    pergunta: "Como eu pago?",
    resposta:
      "Por Pix, pelo celular. A TV mostra um código, você escolhe o plano e paga. A TV libera sozinha quando o pagamento é confirmado.",
  },
  {
    pergunta: "Posso usar em mais de uma TV?",
    resposta: "Cada plano vale para uma TV. Para outra TV, é outro plano.",
  },
  {
    pergunta: "Reinstalei o app. Perdi o plano?",
    resposta: "Não. Abra Configurações, entre em Assinatura e escolha Restaurar plano.",
  },
  {
    pergunta: "Posso trocar de lista depois?",
    resposta: "Pode, quando quiser, em Configurações ou pelo celular. O plano continua valendo.",
  },
  {
    pergunta: "E se eu não gostar?",
    resposta:
      "É só não pagar. O teste acaba sozinho e nada é cobrado, porque você não cadastra cartão.",
  },
  {
    pergunta: "Funciona na minha TV?",
    resposta:
      "Funciona em Roku (TVs e aparelhos), em TVs com Android TV ou Google TV e em TV Box Android. Se a sua TV usa outro sistema, como Samsung e LG, basta ligar nela um aparelho Roku ou um TV Box.",
  },
];

function Bloco({
  id,
  escuro,
  children,
  className,
}: {
  id?: string;
  escuro?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={classes("scroll-mt-4 border-b border-borda-suave", escuro && "bg-rebaixado")}
    >
      <div className={classes("mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20", className)}>
        {children}
      </div>
    </section>
  );
}

const Chamada = ({ assunto, children }: { assunto: string; children: ReactNode }) => (
  <div className="flex flex-col gap-2">
    <p className="text-corpo font-semibold text-principal">{assunto}</p>
    <h2 className="text-chamada font-bold tracking-tight">{children}</h2>
  </div>
);

const SemCartao = () => (
  <p className="flex items-center gap-2 text-mini text-apoio sm:text-corpo">
    <Check aria-hidden="true" className="size-4.5 shrink-0 text-certo" />
    Sem cartão. Você só paga se quiser continuar.
  </p>
);

function Testar({ children, centro }: { children: ReactNode; centro?: boolean }) {
  return (
    <div className={classes("flex flex-col gap-3", centro && "items-center")}>
      <BotaoLink variante="principal" grande href="/tv" className="max-sm:w-full sm:min-w-64">
        <MonitorDown aria-hidden="true" className="size-5" />
        {children}
      </BotaoLink>
      <SemCartao />
    </div>
  );
}

/** Foto da tela com a capa genérica: página que vende não usa imagem do TMDB. */
const Foto = ({ arquivo, alt }: { arquivo: string; alt: string }) => (
  <MolduraTv semPe>
    <Image
      src={`/miniaturas/${arquivo}.webp`}
      alt={alt}
      fill
      sizes="(min-width: 1024px) 40rem, 100vw"
      className="object-cover object-top"
    />
  </MolduraTv>
);

/** A página de apresentação. Quem chega pelo link de um parceiro vê a indicação no alto. */
export function PaginaDoSite({
  indicacao,
  desconto,
}: {
  indicacao?: ReactNode;
  desconto?: number;
}) {
  return (
    <>
      <TopoDoSite />
      {indicacao}
      <main>
        <section className="border-b border-borda-suave">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-9 sm:px-6 lg:grid-cols-[1fr_1.25fr] lg:px-10 lg:py-20">
            <div className="flex flex-col items-start gap-6">
              <Selo tom="certo">Para Roku, Android TV e TV Box</Selo>
              <h1 className="text-abre font-bold tracking-tight">
                Sua lista de IPTV na sua TV, sem complicação.
              </h1>
              <p className="max-w-[52ch] text-destaque text-pretty text-apoio">
                Para quem tem Roku, Android TV ou TV Box e já tem uma lista. O SofáIPTV organiza os
                canais, os filmes e as séries num app todo em português. Você cadastra pelo celular
                e assiste na TV.
              </p>
              <Testar>Testar 7 dias grátis</Testar>
              <p className="text-corpo text-discreto">
                <APartirDe desconto={desconto} />{" "}
                <a
                  href="#como-funciona"
                  className="text-texto underline underline-offset-4 hover:text-forte"
                >
                  Ver como funciona
                </a>
              </p>
            </div>
            <MolduraTv>
              <Image
                src="/miniaturas/capa.webp"
                alt="Início do SofáIPTV na TV, com TV ao vivo, filmes, séries e continuar assistindo"
                fill
                preload
                sizes="(min-width: 1024px) 42rem, 100vw"
                className="object-cover"
              />
            </MolduraTv>
          </div>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="grid items-center gap-5 border-t border-borda-suave py-9 lg:grid-cols-[auto_1fr_16rem] lg:gap-16">
              <p className="text-corpo font-semibold text-principal">Funciona em</p>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-destaque font-semibold text-apoio sm:flex sm:justify-between sm:text-secao">
                {APARELHOS.map((nome) => (
                  <li key={nome}>{nome}</li>
                ))}
              </ul>
              <p className="text-mini text-discreto sm:text-corpo">
                Samsung, LG ou outra TV? Ligue nela um aparelho Roku ou um TV Box.
              </p>
            </div>
          </div>
        </section>

        <Bloco escuro className="flex flex-col gap-8">
          <Chamada assunto="O que muda">Assistir à sua lista não devia dar trabalho</Chamada>
          <ul className="grid gap-4 md:grid-cols-3 lg:gap-6">
            {MUDANCAS.map(({ antes, agora }) => (
              <li key={antes} className="contents">
                <Cartao className="flex flex-col gap-3">
                  <p className="flex gap-3 text-discreto">
                    <X aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-erro" />
                    <span className="sr-only">Antes: </span>
                    <s>{antes}</s>
                  </p>
                  <p className="flex gap-3 text-destaque font-semibold text-forte">
                    <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-certo" />
                    {agora}
                  </p>
                </Cartao>
              </li>
            ))}
          </ul>
        </Bloco>

        <Bloco id="como-funciona" className="flex flex-col gap-10">
          <Chamada assunto="Como funciona">Três passos e você já está assistindo</Chamada>
          <ol className="grid gap-8 md:grid-cols-3 lg:gap-12">
            {PASSOS.map(({ titulo, texto }, i) => (
              <li key={titulo} className="flex gap-4 md:flex-col">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-pilula bg-principal text-secao font-bold text-tinta"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-secao font-semibold">{titulo}</h3>
                  <p className="mt-1.5 text-pretty text-apoio">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <Testar centro>Começar o teste grátis</Testar>
        </Bloco>

        <Bloco escuro className="flex flex-col gap-10">
          <Chamada assunto="O app por dentro">
            Feito para o controle remoto, não para o mouse
          </Chamada>
          <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
            <Foto arquivo="tv-ao-vivo-grande" alt="Lista de canais com a programação de cada um" />
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-secao font-semibold">TV ao vivo</h3>
                <p className="mt-1.5 text-apoio">
                  Canais separados por categoria, com o que está passando agora.
                </p>
              </div>
              <ul className="flex flex-col gap-3.5">
                {RECURSOS.map(({ icone: Icone, texto }) => (
                  <li key={texto} className="flex items-center gap-3.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-pilula border border-borda bg-superficie">
                      <Icone aria-hidden="true" className="size-4.5 text-principal" />
                    </span>
                    {texto}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Foto arquivo="filme-grande" alt="Página de um filme, com sinopse e nota" />
              <div>
                <h3 className="text-secao font-semibold">Filmes</h3>
                <p className="mt-1 text-apoio">Capa, sinopse e nota antes de dar o play.</p>
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <Foto arquivo="series-grande" alt="Todas as séries da lista, com nota" />
              <div>
                <h3 className="text-secao font-semibold">Séries</h3>
                <p className="mt-1 text-apoio">
                  Todas as séries da lista, com capa e nota, separadas por categoria.
                </p>
              </div>
            </div>
          </div>
        </Bloco>

        <Bloco id="planos" className="flex flex-col gap-9 md:text-center">
          <Chamada assunto="Planos">
            <TituloDosPlanos />
          </Chamada>
          <PlanosDoSite />
          <ul className="flex flex-col gap-3 text-corpo md:flex-row md:flex-wrap md:justify-center md:gap-x-9">
            {[
              "Pagamento por Pix, pelo celular",
              "Cada plano vale para uma TV",
              "Tem cupom? Use na hora de pagar",
            ].map((texto) => (
              <li key={texto} className="flex items-center gap-2.5">
                <Check aria-hidden="true" className="size-4.5 shrink-0 text-certo" />
                {texto}
              </li>
            ))}
          </ul>
          <Testar centro>Testar grátis antes de escolher</Testar>
        </Bloco>

        <Bloco
          id="ja-tenho"
          escuro
          className="grid items-center gap-5 py-7 lg:grid-cols-[auto_1fr_1fr] lg:gap-8 lg:py-7"
        >
          <div>
            <h2 className="text-destaque font-semibold">Já tem o app na TV?</h2>
            <p className="text-corpo text-apoio">Resolva pelo celular, sem digitar no controle.</p>
          </div>
          {[
            {
              href: "/lista",
              titulo: "Cadastrar ou trocar a lista",
              endereco: "sofaiptv.com.br/lista",
              icone: List,
            },
            {
              href: "/assinar",
              titulo: "Assinar ou renovar",
              endereco: "sofaiptv.com.br/assinar",
              icone: CreditCard,
            },
          ].map(({ href, titulo, endereco, icone: Icone }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-17 items-center gap-4 rounded-cartao border border-borda bg-superficie px-5 py-3 transition-colors hover:bg-borda-suave"
            >
              <Icone aria-hidden="true" className="size-5.5 shrink-0 text-principal" />
              <span className="min-w-0 flex-1">
                <span className="block text-corpo font-semibold text-forte">{titulo}</span>
                <span className="block text-mini text-apoio">{endereco}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
            </Link>
          ))}
        </Bloco>

        <Bloco id="duvidas" className="grid gap-8 lg:grid-cols-[1fr_2.6fr] lg:gap-14">
          <Chamada assunto="Dúvidas">O que mais perguntam</Chamada>
          <dl className="gap-x-12 md:columns-2">
            {DUVIDAS.map(({ pergunta, resposta }) => (
              <div
                key={pergunta}
                className="break-inside-avoid border-t border-borda-suave pt-5 pb-7"
              >
                <dt className="text-destaque font-semibold text-forte">{pergunta}</dt>
                <dd className="mt-1.5 text-pretty text-apoio">{resposta}</dd>
              </div>
            ))}
          </dl>
        </Bloco>

        <Bloco className="grid items-center gap-10 lg:grid-cols-2 lg:gap-24">
          <div className="flex flex-col items-start gap-6">
            <Chamada assunto="Para quem vende lista ou divulga">
              Indique o SofáIPTV e ganhe comissão em cada venda
            </Chamada>
            <p className="text-destaque text-pretty text-apoio">
              Você recebe um link e um cupom com o seu nome. Cada pessoa que assinar por eles gera
              comissão para você, e não custa nada participar.
            </p>
            <ul className="flex flex-col gap-3">
              {[
                { icone: CreditCard, texto: "O cliente paga com desconto pelo seu link ou cupom." },
                { icone: List, texto: "Você acompanha cada venda no seu painel." },
                { icone: Check, texto: "Recebe por Pix, 10 dias depois de cada venda." },
              ].map(({ icone: Icone, texto }) => (
                <li key={texto} className="flex gap-3">
                  <Icone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-principal" />
                  {texto}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 max-sm:w-full">
              <BotaoLink grande href="/site/parceiro" className="max-sm:w-full">
                Quero ser parceiro
              </BotaoLink>
              <LinkTexto href="/entrar">Já sou parceiro: entrar no painel</LinkTexto>
            </div>
          </div>
          <Foto
            arquivo="parceiro-grande"
            alt="Painel do parceiro, com o cupom, o bônus e as vendas"
          />
        </Bloco>

        <Bloco escuro className="flex flex-col items-center gap-6 text-center">
          <Poltrona className="h-24" />
          <h2 className="text-chamada font-bold tracking-tight">
            O sofá você já tem. Falta só o app.
          </h2>
          <p className="text-destaque text-apoio">
            Instale, cadastre a sua lista e assista 7 dias grátis.
          </p>
          <Testar centro>Instalar e testar grátis</Testar>
        </Bloco>
      </main>
      <footer>
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
          <Marca />
          <nav aria-label="Rodapé" className="-mx-3 flex flex-wrap">
            {[
              { href: "/site/parceiro", titulo: "Seja parceiro" },
              { href: "/entrar", titulo: "Área do parceiro" },
              { href: "/", titulo: "Sobre o projeto" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex min-h-11 items-center px-3 text-corpo text-apoio hover:text-forte"
              >
                {link.titulo}
              </Link>
            ))}
          </nav>
          <p className="text-corpo text-discreto">© 2026 SofáIPTV</p>
        </div>
      </footer>
    </>
  );
}
