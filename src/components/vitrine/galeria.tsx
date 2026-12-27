import { Chip } from "@/components/ui/chip";
import { Miniatura } from "@/components/ui/miniatura";
import { contarTelas, type Grupo, grupos, type Secao, type Tela } from "@/lib/telas";

function Fileira({ telas, estreita }: { telas: Tela[]; estreita?: boolean }) {
  if (!telas.length) return null;
  return (
    <ul
      className={
        estreita
          ? "grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 lg:gap-x-5"
          : "grid grid-cols-2 gap-x-3 gap-y-6 lg:grid-cols-4 lg:gap-x-5"
      }
    >
      {telas.map((tela) => (
        <li key={tela.slug}>
          <Miniatura tela={tela} />
        </li>
      ))}
    </ul>
  );
}

function BlocoSecao({ secao, grupo }: { secao: Secao; grupo: Grupo }) {
  // Seção com o mesmo nome do grupo: o nome já está logo acima, então a descrição vira o título.
  const repetida = secao.titulo === grupo.nome;
  const titulo = repetida ? secao.descricao : secao.titulo;
  const descricao = repetida ? "" : secao.descricao;
  return (
    <section aria-label={titulo || grupo.nome} className="flex flex-col gap-5">
      {grupo.secoes.length > 1 && (
        <div>
          <h3 className="text-destaque font-semibold">{titulo}</h3>
          {descricao && <p className="text-corpo text-apoio">{descricao}</p>}
        </div>
      )}
      <Fileira telas={secao.telas.filter((tela) => tela.aparelho !== "celular")} />
      <Fileira telas={secao.telas.filter((tela) => tela.aparelho === "celular")} estreita />
    </section>
  );
}

function BlocoGrupo({ grupo }: { grupo: Grupo }) {
  return (
    <section
      id={grupo.id}
      aria-labelledby={`titulo-${grupo.id}`}
      className="flex scroll-mt-6 flex-col gap-10 border-t border-borda-suave pt-10"
    >
      <div>
        <h2 id={`titulo-${grupo.id}`} className="text-titulo font-bold tracking-tight">
          {grupo.nome}
        </h2>
        <p className="mt-1.5 text-apoio">
          {grupo.resumo} {contarTelas(grupo)} telas.
        </p>
      </div>
      {grupo.secoes.map((secao) => (
        <BlocoSecao key={secao.id} secao={secao} grupo={grupo} />
      ))}
    </section>
  );
}

export function Galeria() {
  return (
    <div id="telas" className="mx-auto flex max-w-7xl scroll-mt-6 flex-col gap-14 px-4 sm:px-6">
      <nav aria-label="Conjuntos de telas" className="flex flex-wrap gap-2">
        {grupos.map((grupo) => (
          <Chip key={grupo.id} href={`#${grupo.id}`} contagem={contarTelas(grupo)}>
            {grupo.nome}
          </Chip>
        ))}
      </nav>
      {grupos.map((grupo) => (
        <BlocoGrupo key={grupo.id} grupo={grupo} />
      ))}
    </div>
  );
}
