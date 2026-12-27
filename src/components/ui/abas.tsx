"use client";

import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { classes } from "@/lib/classes";

const TRILHO = "inline-flex rounded-cartao border border-borda bg-rebaixado p-0.5";

const item = (ativo: boolean) =>
  classes(
    "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-botao px-3.5 text-corpo font-semibold whitespace-nowrap transition-colors",
    ativo ? "bg-borda text-forte" : "text-apoio hover:text-forte",
  );

/** Abas que trocam o conteúdo na mesma página. Setas do teclado mudam de aba. */
export function Abas({
  rotulo,
  abas,
}: {
  rotulo: string;
  abas: { id: string; titulo: string; conteudo: ReactNode }[];
}) {
  const base = useId();
  const [ativa, setAtiva] = useState(0);

  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const nova = (ativa + passo + abas.length) % abas.length;
    setAtiva(nova);
    evento.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[nova]?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label={rotulo}
        onKeyDown={aoTeclar}
        className={classes(TRILHO, "w-fit")}
      >
        {abas.map((aba, i) => (
          <button
            key={aba.id}
            type="button"
            role="tab"
            id={`${base}-${aba.id}`}
            aria-selected={i === ativa}
            aria-controls={`${base}-painel`}
            tabIndex={i === ativa ? 0 : -1}
            onClick={() => setAtiva(i)}
            className={item(i === ativa)}
          >
            {aba.titulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-painel`} aria-labelledby={`${base}-${abas[ativa]?.id}`}>
        {abas[ativa]?.conteudo}
      </div>
    </div>
  );
}

/** Escolha entre poucas opções lado a lado, sem painel de conteúdo. */
export function Alternador<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  larga,
  quebra,
}: {
  rotulo: string;
  opcoes: { valor: T; titulo: string; icone?: ReactNode }[];
  valor: T;
  aoMudar: (valor: T) => void;
  /** Ocupa a largura toda, com as opções do mesmo tamanho. */
  larga?: boolean;
  /** Muitas opções: passa para outra linha quando não cabem. */
  quebra?: boolean;
}) {
  return (
    <fieldset
      className={classes(TRILHO, larga ? "w-full *:flex-1" : "w-fit", quebra && "flex-wrap")}
    >
      <legend className="sr-only">{rotulo}</legend>
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          type="button"
          aria-pressed={opcao.valor === valor}
          onClick={() => aoMudar(opcao.valor)}
          className={item(opcao.valor === valor)}
        >
          {opcao.icone}
          {opcao.titulo}
        </button>
      ))}
    </fieldset>
  );
}

/** Como o Alternador, mas cada opção é uma página. */
export function AlternadorLinks({
  rotulo,
  opcoes,
}: {
  rotulo: string;
  opcoes: { href: string; titulo: string; atual: boolean; icone?: ReactNode }[];
}) {
  return (
    <nav aria-label={rotulo} className={classes(TRILHO, "w-fit")}>
      {opcoes.map((opcao) => (
        <Link
          key={opcao.href}
          href={opcao.href}
          aria-current={opcao.atual ? "page" : undefined}
          className={item(opcao.atual)}
        >
          {opcao.icone}
          {opcao.titulo}
        </Link>
      ))}
    </nav>
  );
}
