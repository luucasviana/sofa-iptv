"use client";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Monitor,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Alternador, AlternadorLinks } from "@/components/ui/abas";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Selecao } from "@/components/ui/campo";
import { Selo } from "@/components/ui/selo";
import { TelaViva, useLargura } from "@/components/vitrine/tela-viva";
import type { Tela } from "@/lib/telas";
import { useMensagens } from "@/lib/use-mensagens";

type Vizinha = Pick<Tela, "slug" | "titulo"> | null;

// Altura que não é da tela quando ela aparece inteira, sem rolar: a margem e a linha do aviso.
const MARGEM = 48;
const AVISO = 24;
const ZOOM_NO_CELULAR = 0.55;

const estaDigitando = (alvo: EventTarget | null) =>
  alvo instanceof HTMLElement && Boolean(alvo.closest("input, textarea, select"));

function Passo({ para, sentido }: { para: Vizinha; sentido: "anterior" | "próxima" }) {
  const Icone = sentido === "anterior" ? ChevronLeft : ChevronRight;
  const icone = <Icone aria-hidden="true" className="size-5" />;
  if (!para) {
    return (
      <Botao soIcone disabled aria-label={`Não há tela ${sentido}`}>
        {icone}
      </Botao>
    );
  }
  return (
    <BotaoLink
      soIcone
      href={`/telas/${para.slug}`}
      aria-label={`Tela ${sentido}: ${para.titulo}`}
      title={para.titulo}
    >
      {icone}
    </BotaoLink>
  );
}

export function Visualizador({
  tela,
  grupo,
  posicao,
  total,
  anterior,
  proxima,
}: {
  tela: Tela;
  grupo: string;
  posicao: number;
  total: number;
  anterior: Vizinha;
  proxima: Vizinha;
}) {
  const router = useRouter();
  const moldura = useRef<HTMLIFrameElement>(null);
  const [palco, larguraLivre] = useLargura<HTMLDivElement>();
  const [alturaLivre, setAlturaLivre] = useState(0);
  const [zoom, setZoom] = useState<"ajustar" | "ampliar">("ajustar");
  const [variacao, setVariacao] = useState<Record<string, string>>({});

  const irPara = (vizinha: Vizinha) => vizinha && router.push(`/telas/${vizinha.slug}`);

  const aoTeclar = useEffectEvent((tecla: string) => {
    if (tecla === "ArrowLeft") irPara(anterior);
    if (tecla === "ArrowRight") irPara(proxima);
  });

  useEffect(() => {
    const medir = () => {
      const topo = palco.current?.closest("main")?.offsetTop ?? 0;
      const livre = innerHeight - topo - MARGEM - AVISO;
      // Janela baixa, como o celular deitado: usa a altura toda e o cabeçalho sai com a rolagem.
      setAlturaLivre(livre > 480 ? livre : innerHeight - MARGEM);
    };
    const teclar = (evento: KeyboardEvent) => {
      if (evento.altKey || evento.ctrlKey || evento.metaKey || estaDigitando(evento.target)) return;
      aoTeclar(evento.key);
    };
    medir();
    addEventListener("resize", medir);
    addEventListener("keydown", teclar);
    return () => {
      removeEventListener("resize", medir);
      removeEventListener("keydown", teclar);
    };
  }, [palco]);

  useMensagens(moldura, (mensagem) => {
    if (mensagem.tipo === "abrir") router.push(`/telas/${mensagem.slug}`);
    if (mensagem.tipo === "tecla") aoTeclar(mensagem.tecla);
  });

  // Tela de TV aparece inteira. As outras cabem na largura e rolam com a página.
  const naLargura = Math.min(1, larguraLivre / tela.largura);
  const naAltura = alturaLivre / tela.altura;
  const ajustada =
    tela.aparelho === "tv" && larguraLivre >= 640 ? Math.min(naLargura, naAltura) : naLargura;
  const ampliada = ajustada < 0.35 ? ZOOM_NO_CELULAR : 1;
  const podeAmpliar = larguraLivre > 0 && ajustada < 0.9;
  const escala = zoom === "ampliar" && podeAmpliar ? ampliada : ajustada;

  const consulta = Object.keys(variacao).length ? `?${new URLSearchParams(variacao)}` : "";
  const ehCelular = tela.aparelho === "celular";

  return (
    <div className="flex min-h-dvh flex-col">
      {/* No computador é uma linha só. No celular, só o título e as setas ficam presos no topo. */}
      <header className="contents lg:sticky lg:top-0 lg:z-fixo lg:flex lg:items-center lg:border-b lg:border-borda-suave lg:bg-fundo lg:pr-3">
        <div className="sticky top-0 z-fixo flex items-center gap-3 border-b border-borda-suave bg-fundo px-3 py-2.5 sm:px-5 lg:static lg:min-w-0 lg:flex-1 lg:border-0">
          <BotaoLink variante="discreto" soIcone href="/#telas" aria-label="Voltar para as telas">
            <ArrowLeft aria-hidden="true" className="size-5" />
          </BotaoLink>
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 text-corpo leading-tight font-semibold sm:text-destaque">
              {tela.titulo}
            </h1>
            <p className="truncate text-mini text-apoio">
              {grupo} · {posicao} de {total}
            </p>
          </div>
          <nav aria-label="Trocar de tela" className="flex gap-2 pb-0.5">
            <Passo para={anterior} sentido="anterior" />
            <Passo para={proxima} sentido="próxima" />
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-borda-suave px-3 py-3 sm:px-5 lg:border-0 lg:py-0 lg:pl-0">
          {tela.par && (
            <AlternadorLinks
              rotulo="Versão da tela"
              opcoes={[
                {
                  href: `/telas/${ehCelular ? tela.par : tela.slug}`,
                  titulo: "Computador",
                  atual: !ehCelular,
                  icone: <Monitor aria-hidden="true" className="size-4.5" />,
                },
                {
                  href: `/telas/${ehCelular ? tela.slug : tela.par}`,
                  titulo: "Celular",
                  atual: ehCelular,
                  icone: <Smartphone aria-hidden="true" className="size-4.5" />,
                },
              ]}
            />
          )}
          {tela.variacoes.map((v) => (
            <Selecao
              key={v.id}
              compacta
              rotulo={`${v.nome} desta tela`}
              opcoes={v.opcoes}
              value={variacao[v.id] ?? v.padrao}
              onChange={(evento) => setVariacao({ ...variacao, [v.id]: evento.target.value })}
            />
          ))}
          {tela.interativa && <Selo tom="info">Interativa: pode testar</Selo>}
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {podeAmpliar && (
              <Alternador
                rotulo="Tamanho"
                opcoes={[
                  { valor: "ajustar", titulo: "Ajustar" },
                  { valor: "ampliar", titulo: "Ampliar" },
                ]}
                valor={zoom}
                aoMudar={setZoom}
              />
            )}
            <BotaoLink
              variante="discreto"
              href={`/quadros/${tela.slug}.html${consulta}`}
              prefetch={false}
              target="_blank"
            >
              <ExternalLink aria-hidden="true" className="size-4.5" />
              Tamanho real
            </BotaoLink>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center bg-rebaixado pt-6 pb-1 sm:px-5">
        <div ref={palco} className="mx-auto w-full max-w-[1920px] overflow-x-auto">
          {escala > 0 && (
            <div className="mx-auto w-max rounded-cartao shadow-tela">
              <TelaViva ref={moldura} tela={tela} escala={escala} consulta={consulta} />
            </div>
          )}
        </div>
        {larguraLivre > 0 && larguraLivre < 640 && escala < 0.35 && (
          <p className="px-5 pt-5 text-center text-corpo text-balance text-apoio">
            Ficou pequena? Vire o celular de lado ou toque em Ampliar.
          </p>
        )}
        <p className="flex items-center justify-center text-mini text-apoio">
          Dados de demonstração.
          <Link
            href="/#creditos"
            className="flex min-h-11 items-center px-2 text-texto underline underline-offset-4 hover:text-forte"
          >
            Créditos
          </Link>
        </p>
      </main>
    </div>
  );
}
