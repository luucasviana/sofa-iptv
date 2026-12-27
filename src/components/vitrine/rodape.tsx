import Image from "next/image";
import Link from "next/link";
import { Marca } from "@/components/ui/marca";

const LINKS = [
  { href: "/#demonstracao", titulo: "Demonstração" },
  { href: "/#telas", titulo: "Telas" },
  { href: "/#guia", titulo: "Guia de design" },
  { href: "/componentes", titulo: "Componentes" },
];

/** Crédito que os termos do TMDB pedem: a logo, menor que a do projeto, e a frase exata em inglês. */
function Creditos() {
  return (
    <section
      id="creditos"
      aria-labelledby="titulo-creditos"
      className="border-t border-borda-suave pt-6"
    >
      <h2 id="titulo-creditos" className="text-corpo font-semibold">
        Créditos
      </h2>
      <div className="flex flex-col sm:flex-row sm:items-center sm:gap-6">
        <a
          href="https://www.themoviedb.org"
          target="_blank"
          rel="noreferrer"
          aria-label="TMDB, abre em outra aba"
          className="flex min-h-11 shrink-0 items-center self-start sm:self-center"
        >
          <Image src="/tmdb.svg" alt="" width={108} height={14} />
        </a>
        <p className="max-w-[80ch] text-corpo text-pretty text-apoio">
          As capas e as informações de filmes e séries vêm do TMDB.{" "}
          <span lang="en">
            This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise
            approved by TMDB.
          </span>
        </p>
      </div>
    </section>
  );
}

export function Rodape() {
  return (
    <footer className="border-t border-borda-suave bg-rebaixado">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3">
            <Marca />
            <p className="max-w-[60ch] text-corpo text-pretty text-apoio">
              Projeto de código aberto, licença MIT.{" "}
              <strong className="font-semibold text-texto">Dados de demonstração:</strong> os filmes
              e as séries são reais. Canais, clientes, números e códigos são inventados.
            </p>
          </div>
          <nav aria-label="Rodapé" className="-mx-3 flex flex-wrap">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex min-h-11 items-center px-3 text-corpo text-texto underline-offset-4 hover:text-forte hover:underline"
              >
                {link.titulo}
              </Link>
            ))}
          </nav>
        </div>
        <Creditos />
      </div>
    </footer>
  );
}
