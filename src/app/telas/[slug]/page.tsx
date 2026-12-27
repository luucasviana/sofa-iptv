import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Visualizador } from "@/components/vitrine/visualizador";
import { acharTela, telas } from "@/lib/telas";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => telas.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const achada = acharTela((await params).slug);
  if (!achada) return {};
  return {
    title: achada.tela.titulo,
    description: `${achada.tela.titulo}: tela do SofáIPTV, em ${achada.grupo}.`,
  };
}

export default async function PaginaDaTela({ params }: Props) {
  const achada = acharTela((await params).slug);
  if (!achada) notFound();
  const { tela, indice, grupo, anterior, proxima } = achada;
  return (
    <Visualizador
      key={tela.slug}
      tela={tela}
      grupo={grupo}
      posicao={indice + 1}
      total={telas.length}
      anterior={anterior}
      proxima={proxima}
    />
  );
}
