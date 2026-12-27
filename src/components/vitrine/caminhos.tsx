import { BotaoLink } from "@/components/ui/botao";
import { Cartao } from "@/components/ui/cartao";
import { Passos } from "@/components/ui/passos";
import { bytes } from "@/gerado/banco/tamanho.json";

const CAMINHOS = [
  {
    titulo: "Cliente",
    texto: "Chega pelo link de um parceiro, cadastra a lista e assina com o cupom.",
    passos: ["Abra o link do parceiro", "Teste 7 dias ou assine", "Avise que pagou o Pix"],
    href: "/c/ABC123",
    botao: "Começar como cliente",
  },
  {
    titulo: "Dono",
    texto: "Acompanha as vendas, confirma os pagamentos e cuida dos parceiros.",
    passos: ["Confira os números", "Confirme o Pix do cliente", "Pague o saque do parceiro"],
    href: "/painel",
    botao: "Abrir o painel do dono",
  },
  {
    titulo: "Parceiro",
    texto: "Divulga o cupom, vê quem comprou e recebe um bônus por venda.",
    passos: ["Copie o seu link", "Veja a venda e o bônus", "Peça o saque"],
    href: "/parceiro",
    botao: "Abrir o painel do parceiro",
  },
];

/**
 * Entrada para a demonstração. São links comuns, sem pré-carregar: o banco só é baixado na página que
 * precisa dele, nunca aqui.
 */
export function Caminhos() {
  return (
    <section
      id="demonstracao"
      aria-labelledby="titulo-demonstracao"
      className="mx-auto flex w-full max-w-7xl scroll-mt-6 flex-col gap-6 px-4 sm:px-6"
    >
      <div className="flex flex-col gap-2">
        <h2 id="titulo-demonstracao" className="text-titulo font-bold tracking-tight">
          Teste a demonstração
        </h2>
        <p className="max-w-[75ch] text-pretty text-apoio">
          A parte web funciona de ponta a ponta. Faça os três papéis nesta ordem e veja a mesma
          venda passar por cada um. Nada é cobrado, e o que você fizer fica só no seu navegador.
        </p>
      </div>
      <ol className="grid gap-4 lg:grid-cols-3">
        {CAMINHOS.map(({ titulo, texto, passos, href, botao }) => (
          <li key={titulo} className="flex">
            <Cartao aria-label={titulo} className="flex flex-1 flex-col gap-5 sm:p-6">
              <div className="flex flex-col gap-1">
                <h3 className="text-secao font-semibold">{titulo}</h3>
                <p className="text-corpo text-pretty">{texto}</p>
              </div>
              <Passos passos={passos.map((passo) => ({ id: passo, texto: passo }))} />
              <BotaoLink
                href={href}
                prefetch={false}
                variante={href === "/c/ABC123" ? "principal" : "secundario"}
                className="mt-auto"
              >
                {botao}
              </BotaoLink>
            </Cartao>
          </li>
        ))}
      </ol>
      <p className="text-mini text-apoio">
        O banco de dados é um Postgres que roda dentro do navegador. Ele baixa cerca de{" "}
        {Math.round(bytes / 1e6)} MB na primeira página que precisar dele.
      </p>
    </section>
  );
}
