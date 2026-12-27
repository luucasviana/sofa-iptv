"use client";

import { type Ref, useEffect, useRef, useState } from "react";
import type { Tela } from "@/lib/telas";

type Medidas = Pick<Tela, "slug" | "titulo" | "largura" | "altura">;

/** Mede a largura livre de um elemento e avisa quando ela muda. */
export function useLargura<T extends HTMLElement>() {
  const alvo = useRef<T>(null);
  const [largura, setLargura] = useState(0);

  useEffect(() => {
    const elemento = alvo.current;
    if (!elemento) return;
    const observador = new ResizeObserver(() => setLargura(elemento.clientWidth));
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return [alvo, largura] as const;
}

/** A tela gerada, dentro de um iframe do tamanho original e reduzida para caber. */
export function TelaViva({
  tela,
  escala,
  consulta = "",
  ref,
  aoCarregar,
}: {
  tela: Medidas;
  escala: number;
  /** Variação da tela, no formato "?estado=Senha+errada". */
  consulta?: string;
  ref?: Ref<HTMLIFrameElement>;
  aoCarregar?: () => void;
}) {
  return (
    <div
      className="overflow-hidden"
      style={{ width: tela.largura * escala, height: tela.altura * escala }}
    >
      <iframe
        ref={ref}
        key={tela.slug + consulta}
        src={`/quadros/${tela.slug}.html${consulta}`}
        title={tela.titulo}
        width={tela.largura}
        height={tela.altura}
        onLoad={aoCarregar}
        className="block max-w-none origin-top-left"
        style={{ transform: `scale(${escala})` }}
      />
    </div>
  );
}
