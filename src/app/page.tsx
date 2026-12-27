import { BotaoLink } from "@/components/ui/botao";
import { Selo, type Tom } from "@/components/ui/selo";
import { Caminhos } from "@/components/vitrine/caminhos";
import { Galeria } from "@/components/vitrine/galeria";
import { Rodape } from "@/components/vitrine/rodape";
import { Topo } from "@/components/vitrine/topo";
import { TvDaCapa } from "@/components/vitrine/tv-da-capa";
import { telas } from "@/lib/telas";

const ANDAMENTO: { parte: string; situacao: string; tom: Tom; detalhe: string }[] = [
  {
    parte: "Design",
    situacao: "Pronto",
    tom: "certo",
    detalhe: `${telas.length} telas: app de TV, site, painéis e guia de design. Estão todas nesta página.`,
  },
  {
    parte: "Parte web",
    situacao: "Demonstração",
    tom: "info",
    detalhe:
      "Site, cadastro da lista, assinatura e os dois painéis funcionam com dados inventados, no seu navegador. Falta ligar a um servidor e a um Pix de verdade.",
  },
  {
    parte: "App de TV",
    situacao: "Só o desenho",
    tom: "neutro",
    detalhe: "O app para Roku e Android TV ainda não começou a ser programado.",
  },
];

const telasDaTv = telas
  .filter((tela) => tela.aparelho === "tv")
  .map(({ slug, titulo, largura, altura }) => ({ slug, titulo, largura, altura }));

export default function Inicio() {
  return (
    <>
      <Topo />
      <main className="flex flex-col gap-16 pb-20 sm:gap-24">
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-8 sm:px-6 sm:pt-12 lg:gap-10">
          <div className="grid items-end gap-5 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
            <h1 className="text-abre font-bold tracking-tight">
              A sua lista de IPTV numa TV fácil de usar
            </h1>
            <div className="flex flex-col gap-5">
              <p className="max-w-[60ch] text-destaque text-texto">
                O SofáIPTV é um player para Roku, Android TV, Google TV e TV Box. Você cadastra a
                lista pelo celular e assiste na TV. O design está pronto e a parte web já funciona
                em demonstração.
              </p>
              <div className="flex flex-wrap gap-3">
                <BotaoLink variante="principal" href="#demonstracao">
                  Testar a demonstração
                </BotaoLink>
                <BotaoLink href="#telas">Ver as {telas.length} telas</BotaoLink>
              </div>
            </div>
          </div>
          <div className="mx-auto w-full max-w-5xl">
            <TvDaCapa telas={telasDaTv} />
          </div>
        </section>

        <Caminhos />

        <section
          aria-labelledby="andamento"
          className="mx-auto grid w-full max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_2.2fr] lg:gap-14"
        >
          <h2 id="andamento" className="text-titulo font-bold tracking-tight">
            Em que pé está
          </h2>
          <dl className="flex flex-col divide-y divide-borda-suave border-y border-borda-suave">
            {ANDAMENTO.map((item) => (
              <div
                key={item.parte}
                className="grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[7rem_9rem_1fr]"
              >
                <dt className="font-semibold text-forte">{item.parte}</dt>
                <dd>
                  <Selo tom={item.tom}>{item.situacao}</Selo>
                </dd>
                <dd className="text-corpo text-pretty text-apoio">{item.detalhe}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Galeria />
      </main>
      <Rodape />
    </>
  );
}
