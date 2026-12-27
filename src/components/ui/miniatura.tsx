import { MousePointerClick } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Tela } from "@/lib/telas";

// Tamanho em que scripts/gerar-miniaturas.mjs grava cada imagem.
const TAMANHOS = {
  tv: { width: 640, height: 360 },
  computador: { width: 640, height: 400 },
  celular: { width: 312, height: 512 },
};

/** Imagem leve de uma tela, com o nome embaixo. Abre o visualizador. */
export function Miniatura({ tela }: { tela: Tela }) {
  const tamanho = TAMANHOS[tela.aparelho];
  return (
    <Link href={`/telas/${tela.slug}`} className="group flex flex-col gap-2.5 rounded-cartao">
      <span className="block overflow-hidden rounded-cartao border border-borda bg-rebaixado transition-colors group-hover:border-principal">
        <span className="relative block overflow-hidden transition-transform duration-300 ease-saida group-hover:scale-[1.03]">
          <Image
            src={`/miniaturas/${tela.slug}.webp`}
            alt=""
            {...tamanho}
            className="h-auto w-full"
          />
          {/* Se uma capa não carregar, a imagem de baixo mostra a genérica no mesmo lugar. */}
          {tela.capas.map(({ src, x, y, l, a }) => (
            <span
              key={`${x} ${y}`}
              className="absolute"
              style={{ left: `${x}%`, top: `${y}%`, width: `${l}%`, height: `${a}%` }}
            >
              <Image src={src} alt="" fill className="object-cover" />
            </span>
          ))}
          {tela.capas.length > 0 && (
            <Image
              src={`/miniaturas/${tela.slug}-vazada.webp`}
              alt=""
              {...tamanho}
              className="absolute inset-0 h-auto w-full"
            />
          )}
        </span>
      </span>
      <span className="text-mini font-semibold text-pretty text-texto group-hover:text-forte sm:text-corpo">
        {tela.titulo}
        {tela.interativa && (
          <span className="mt-0.5 flex items-center gap-1.5 text-mini font-normal text-info">
            <MousePointerClick aria-hidden="true" className="size-3.5 shrink-0" />
            Interativa
          </span>
        )}
      </span>
    </Link>
  );
}
