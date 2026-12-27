"use client";

import { House, Maximize2, Play } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { MolduraTv } from "@/components/ui/moldura-tv";
import { TelaViva, useLargura } from "@/components/vitrine/tela-viva";
import type { Tela } from "@/lib/telas";
import { useMensagens } from "@/lib/use-mensagens";

const INICIO = "inicio";
const ABERTURA = "abertura";
// A animação da abertura apaga a cena aos 94% de 8,4 segundos.
const FIM_DA_ABERTURA = 7900;

type TelaDaTv = Pick<Tela, "slug" | "titulo" | "largura" | "altura">;

/** TV de verdade na capa: começa com uma imagem leve e vira a tela navegável depois de carregar. */
export function TvDaCapa({ telas }: { telas: TelaDaTv[] }) {
  const router = useRouter();
  const moldura = useRef<HTMLIFrameElement>(null);
  const [caixa, largura] = useLargura<HTMLDivElement>();
  const [slug, setSlug] = useState(INICIO);
  const [ligada, setLigada] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tela = telas.find((t) => t.slug === slug);

  const mostrar = (novo: string) => {
    clearTimeout(relogio.current);
    setSlug(novo);
  };

  useMensagens(moldura, (mensagem) => {
    if (mensagem.tipo !== "abrir") return;
    // As telas de celular não cabem na TV: abrem no visualizador.
    if (telas.some((t) => t.slug === mensagem.slug)) mostrar(mensagem.slug);
    else router.push(`/telas/${mensagem.slug}`);
  });

  useEffect(() => () => clearTimeout(relogio.current), []);

  if (!tela) return null;
  return (
    <figure className="flex flex-col gap-5">
      <MolduraTv>
        <Image
          src="/miniaturas/capa.webp"
          alt="Tela de início do SofáIPTV na TV: TV ao vivo, filmes, séries e continuar assistindo"
          fill
          preload
          sizes="100vw"
          className={ligada ? "invisible" : "object-cover"}
        />
        <div ref={caixa} className={ligada ? "absolute inset-0" : "absolute inset-0 opacity-0"}>
          {largura > 0 && (
            <TelaViva
              ref={moldura}
              tela={tela}
              escala={largura / tela.largura}
              aoCarregar={() => {
                setLigada(true);
                if (slug === ABERTURA) {
                  relogio.current = setTimeout(() => setSlug(INICIO), FIM_DA_ABERTURA);
                }
              }}
            />
          )}
        </div>
      </MolduraTv>
      <figcaption className="flex flex-col items-center gap-3 md:flex-row md:justify-between">
        <p className="text-center text-corpo text-apoio md:text-left">
          <span className="font-semibold text-forte" aria-live="polite">
            {tela.titulo}
          </span>
          <span className="block">Clique ou toque na tela para navegar, como no app.</span>
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {slug === INICIO ? (
            <Botao onClick={() => mostrar(ABERTURA)}>
              <Play aria-hidden="true" className="size-4.5" />
              Ver a abertura
            </Botao>
          ) : (
            <Botao onClick={() => mostrar(INICIO)}>
              <House aria-hidden="true" className="size-4.5" />
              Voltar ao início
            </Botao>
          )}
          <BotaoLink variante="discreto" href={`/telas/${tela.slug}`}>
            <Maximize2 aria-hidden="true" className="size-4.5" />
            Abrir esta tela
          </BotaoLink>
        </div>
      </figcaption>
    </figure>
  );
}
