"use client";

import {
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  Monitor,
  ReceiptText,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useState } from "react";
import { Carregado } from "@/components/demonstracao/carregado";
import { EntrarComo } from "@/components/demonstracao/entrar-como";
import { Acesso } from "@/components/painel/acesso";
import { Botao } from "@/components/ui/botao";
import { Contador } from "@/components/ui/contador";
import { Dialogo } from "@/components/ui/dialogo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { Marca } from "@/components/ui/marca";
import { classes } from "@/lib/classes";
import { painel_resumo, type Resumo, sair } from "@/lib/dados";
import { useDados } from "@/lib/dados/use-dados";

type Item = { href: string; titulo: string; curto?: string; icone: LucideIcon };

const ITENS: Item[] = [
  { href: "/painel", titulo: "Visão geral", curto: "Início", icone: LayoutDashboard },
  { href: "/painel/pedidos", titulo: "Pedidos", icone: ReceiptText },
  { href: "/painel/aparelhos", titulo: "Aparelhos", icone: Monitor },
  { href: "/painel/parceiros", titulo: "Parceiros", icone: Users },
  { href: "/painel/ajustes", titulo: "Ajustes", icone: SlidersHorizontal },
];

const ContextoDoPainel = createContext<Resumo | null>(null);

/** Resumo dos últimos 30 dias, que todo o painel do dono usa. O fim do período é o "hoje" do banco. */
export function usePainel() {
  const resumo = useContext(ContextoDoPainel);
  if (!resumo) throw new Error("usePainel só funciona dentro da moldura do painel");
  return { resumo, hoje: resumo.fim };
}

export const EsperaDoPainel = () => (
  <div className="flex flex-col gap-5">
    <Esqueleto className="h-10 w-56" />
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {["a", "b", "c", "d"].map((lugar) => (
        <Esqueleto key={lugar} className="h-28" />
      ))}
    </div>
    <Esqueleto className="h-96" />
  </div>
);

const ESPACO = "mx-auto max-w-7xl px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:py-9";

export function MolduraDoPainel({ children }: { children: ReactNode }) {
  return (
    <Acesso
      de="dono"
      espera={
        <div className={ESPACO}>
          <EsperaDoPainel />
        </div>
      }
    >
      <Painel>{children}</Painel>
    </Acesso>
  );
}

function Painel({ children }: { children: ReactNode }) {
  const router = useRouter();
  const consulta = useDados("painel", () => painel_resumo());
  const { para_confirmar, saques_para_pagar } = consulta.dados ?? {};
  const esperando: Record<string, { valor: number; texto: string }> = {
    "/painel/pedidos": { valor: para_confirmar?.pedidos ?? 0, texto: "para confirmar" },
    "/painel/parceiros": { valor: saques_para_pagar?.pedidos ?? 0, texto: "saques para pagar" },
  };
  function aoSair() {
    router.push("/entrar");
    sair();
  }
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 flex h-dvh flex-col gap-7 overflow-y-auto border-r border-borda-suave bg-rebaixado px-4 py-7 max-lg:hidden">
        <Marca legenda="Painel do dono" className="px-2" />
        <Menu esperando={esperando} />
        <div className="mt-auto flex flex-col gap-3">
          <VerComoParceiro />
          <div className="flex items-center gap-3 border-t border-borda pt-4 pl-2">
            <Dono />
            <Botao variante="discreto" soIcone aria-label="Sair do painel" onClick={aoSair}>
              <LogOut aria-hidden="true" className="size-4.5" />
            </Botao>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <TopoDoCelular aoSair={aoSair} />
        <main className={ESPACO}>
          <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
            {(resumo) => <ContextoDoPainel value={resumo}>{children}</ContextoDoPainel>}
          </Carregado>
        </main>
      </div>
      <MenuDoCelular esperando={esperando} />
    </div>
  );
}

const estaEm = (caminho: string, href: string) =>
  href === "/painel" ? caminho === href : caminho.startsWith(href);

type ComEspera = { esperando: Record<string, { valor: number; texto: string }> };

function Menu({ esperando }: ComEspera) {
  const caminho = usePathname();
  return (
    <nav aria-label="Painel" className="flex flex-col gap-1">
      {ITENS.map(({ href, titulo, icone: Icone }) => {
        const atual = estaEm(caminho, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={classes(
              "flex min-h-11 items-center gap-3 rounded-botao px-3 font-semibold transition-colors",
              atual
                ? "bg-principal-fundo text-forte"
                : "text-apoio hover:bg-borda-suave hover:text-forte",
            )}
          >
            <Icone
              aria-hidden="true"
              className={classes("size-5 shrink-0", atual && "text-principal")}
            />
            <span className="flex-1">{titulo}</span>
            {esperando[href] && <Contador {...esperando[href]} />}
          </Link>
        );
      })}
    </nav>
  );
}

function MenuDoCelular({ esperando }: ComEspera) {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Painel"
      className="fixed inset-x-0 bottom-0 z-fixo grid grid-cols-5 border-t border-borda bg-rebaixado pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {ITENS.map(({ href, titulo, curto, icone: Icone }) => {
        const atual = estaEm(caminho, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={atual ? "page" : undefined}
            className={classes(
              "relative flex min-h-16 flex-col items-center justify-center gap-1 text-mini font-semibold",
              atual ? "text-forte" : "text-apoio",
            )}
          >
            <span
              className={classes(
                "flex h-7 w-12 items-center justify-center rounded-pilula",
                atual && "bg-principal-fundo text-principal",
              )}
            >
              <Icone aria-hidden="true" className="size-5" />
            </span>
            {curto ?? titulo}
            {esperando[href] && (
              <span className="absolute top-0.5 left-1/2 ml-2">
                <Contador {...esperando[href]} />
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

const Dono = () => (
  <>
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-pilula bg-borda-suave"
    >
      <UserRound className="size-4.5" />
    </span>
    <p className="min-w-0 flex-1 leading-tight">
      <span className="block text-corpo font-semibold text-forte">Dono do app</span>
      <span className="text-mini text-apoio">Acesso completo</span>
    </p>
  </>
);

const VerComoParceiro = () => (
  <EntrarComo quem={{ cupom: "ABC123" }} className="px-2 text-mini">
    <Users aria-hidden="true" className="size-4.5" />
    Ver o painel do parceiro
  </EntrarComo>
);

function TopoDoCelular({ aoSair }: { aoSair: () => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <header className="flex min-h-18 items-center justify-between px-4 sm:px-6 lg:hidden">
      <Marca legenda="Painel do dono" />
      <Botao soIcone aria-label="Sua conta" onClick={() => setAberto(true)}>
        <UserRound aria-hidden="true" className="size-4.5" />
      </Botao>
      <Dialogo aberto={aberto} titulo="Sua conta" aoFechar={() => setAberto(false)}>
        <div className="flex flex-col gap-4 pb-1">
          <div className="flex items-center gap-3">
            <Dono />
          </div>
          <VerComoParceiro />
          <Botao onClick={aoSair}>
            <LogOut aria-hidden="true" className="size-4.5" />
            Sair do painel
          </Botao>
        </div>
      </Dialogo>
    </header>
  );
}
